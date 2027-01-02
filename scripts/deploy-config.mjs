// Writes the Wrangler configuration of one deployment. Everything that names a Cloudflare resource
// comes from the deployer's config.json and from here, never from the version being deployed.
// A setting in that version that is not listed here stops the run.
//
//   node deploy-config.mjs --config config.json --environment dev --version v1.0.0 \
//     --commit abc1234 --database-id ID --bundle bundle --output run/wrangler.json \
//     --audience AUD --team https://NAME.cloudflareaccess.com
//
// The last two are needed by versions that check logins, and are left out for older ones. --team is
// empty only while an address is published for the first time, and the app then refuses everyone.
//
// The environment "local" is the temporary copy that pull request tests use: it has no address.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';
import ts from 'typescript';

function stop(message) {
  process.stderr.write(`STOP: ${message}\n`);
  process.exit(1);
}

const names = ['config', 'environment', 'version', 'commit', 'database-id', 'bundle', 'output'];
const { values } = parseArgs({
  options: Object.fromEntries(
    [...names, 'audience', 'team'].map((name) => [name, { type: 'string' }]),
  ),
});
for (const name of names) if (values[name] === undefined) stop(`--${name} is missing`);
const { environment, bundle, output } = values;
if (!['local', 'dev', 'uat', 'prod'].includes(environment)) stop('unknown environment');

const settings = JSON.parse(readFileSync(values.config, 'utf8'));
if (!/^[a-z][a-z0-9-]{1,30}[a-z0-9]$/.test(settings.name ?? '')) {
  stop('config.json has no valid "name"');
}
const domain = settings.domains?.[environment];
if (
  environment !== 'local' &&
  !/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(domain ?? '')
) {
  stop(`config.json has no valid domain for ${environment}`);
}

// The version being deployed, read as data.
const source = readFileSync(join(bundle, 'wrangler.jsonc'), 'utf8');
const { config: app, error } = ts.parseConfigFileTextToJson('wrangler.jsonc', source);
if (error || typeof app !== 'object') stop('the wrangler.jsonc of this version cannot be read');

function only(object, allowed, where) {
  for (const key of Object.keys(object ?? {})) {
    if (!allowed.includes(key)) {
      stop(
        `this version needs "${where}${key}", which this deploy workflow does not know. ` +
          'Upgrade the version in your private repository.',
      );
    }
  }
}

only(
  app,
  [
    '$schema',
    'name',
    'main',
    'compatibility_date',
    'compatibility_flags',
    'send_metrics',
    'workers_dev',
    'preview_urls',
    'assets',
    'd1_databases',
    'vars',
    'secrets',
  ],
  '',
);
only(app.assets, ['not_found_handling', 'run_worker_first'], 'assets.');
const loginSettings = ['ACCESS_TEAM_DOMAIN', 'ACCESS_AUD'];
only(app.vars, ['APP_ENV', 'APP_VERSION', 'APP_COMMIT', ...loginSettings], 'vars.');
const checksLogins = loginSettings.some((name) => name in (app.vars ?? {}));
const audience = values.audience ?? '';
const team = values.team ?? '';
if (checksLogins && environment !== 'local' && !audience) {
  stop('this version checks logins, and no --audience was given');
}
if (team && !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(team)) {
  stop('--team is not the address of a Zero Trust team');
}
only(app.secrets, ['required'], 'secrets.');
// The key that encrypts what users type: see decision 0027. Wrangler refuses to publish without it.
const secrets = app.secrets?.required ?? [];
for (const secret of secrets) only({ [secret]: '' }, ['DATA_KEY'], 'secrets.');
const databases = app.d1_databases ?? [];
if (databases.length > 1 || databases.some((database) => database.binding !== 'DB')) {
  stop('this version needs another database. Upgrade the version in your private repository.');
}
for (const database of databases) {
  only(database, ['binding', 'database_name', 'database_id', 'migrations_dir'], 'd1_databases.');
}

const here = dirname(output);
const main = join(bundle, 'worker', 'index.js');
if (!existsSync(main)) stop(`${main} does not exist`);
const path = (file) => relative(here, file);
const resource = `${settings.name}-${environment}`;

const result = {
  name: resource,
  main: path(main),
  // The build already bundled the code.
  no_bundle: true,
  rules: [{ type: 'ESModule', globs: ['**/*.js', '**/*.mjs'] }],
  compatibility_date: app.compatibility_date,
  compatibility_flags: app.compatibility_flags ?? [],
  send_metrics: false,
  // The protected address is the only way in.
  workers_dev: false,
  preview_urls: false,
  ...(environment === 'local' ? {} : { routes: [{ pattern: domain, custom_domain: true }] }),
  assets: {
    directory: path(join(bundle, 'client')),
    not_found_handling: app.assets?.not_found_handling,
    run_worker_first: app.assets?.run_worker_first,
  },
  d1_databases: [
    {
      binding: 'DB',
      database_name: resource,
      database_id: values['database-id'],
      migrations_dir: path(join(bundle, 'migrations')),
    },
  ],
  vars: {
    APP_ENV: environment,
    APP_VERSION: values.version,
    APP_COMMIT: values.commit,
    ...(checksLogins ? { ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: audience } : {}),
  },
  // A local copy has a public key in its code.
  ...(environment === 'local' || !secrets.length ? {} : { secrets: { required: secrets } }),
};

mkdirSync(here, { recursive: true });
writeFileSync(output, JSON.stringify(result, null, 2));