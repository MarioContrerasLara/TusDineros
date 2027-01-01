// What decides where a deployment goes and whether it may happen. Nothing real is contacted.
import { execFile, execFileSync } from 'node:child_process';
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

let dir: string;
beforeEach(() => (dir = mkdtempSync(join(tmpdir(), 'deployment-'))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function run(command: string, args: string[], env: Record<string, string> = {}) {
  return new Promise<{ code: number; output: string }>((done) => {
    execFile(command, args, { env: { ...process.env, ...env } }, (error, stdout, stderr) =>
      done({ code: error ? Number(error.code) : 0, output: stdout + stderr }),
    );
  });
}

// A built version of the app, with the settings it asks for.
function bundle(settings: object = {}) {
  mkdirSync(join(dir, 'bundle', 'worker'), { recursive: true });
  mkdirSync(join(dir, 'bundle', 'migrations'), { recursive: true });
  writeFileSync(join(dir, 'bundle', 'worker', 'index.js'), 'export default {};');
  writeFileSync(
    join(dir, 'bundle', 'wrangler.jsonc'),
    JSON.stringify({ name: 'app', compatibility_date: '2026-01-01', ...settings }),
  );
  writeFileSync(
    join(dir, 'config.json'),
    JSON.stringify({
      name: 'example-app',
      domains: { dev: 'app-dev.example.com', uat: 'app-uat.example.com', prod: 'app.example.com' },
    }),
  );
}

function deployConfig(environment: string, extra: string[] = []) {
  return run(process.execPath, [
    'scripts/deploy-config.mjs',
    ...['--config', join(dir, 'config.json'), '--environment', environment],
    ...['--version', 'v1.0.0', '--commit', 'abc1234', '--database-id', `id-of-${environment}`],
    ...['--bundle', join(dir, 'bundle'), '--output', join(dir, 'run', 'wrangler.json')],
    ...extra,
  ]);
}

const written = () => JSON.parse(readFileSync(join(dir, 'run', 'wrangler.json'), 'utf8'));

describe('the configuration of a deployment', () => {
  test('names resources for the chosen environment, whatever the version asks for', async () => {
    // A version that tries to point DEV at the PROD database and address.
    bundle({
      workers_dev: true,
      d1_databases: [
        { binding: 'DB', database_name: 'example-app-prod', database_id: 'id-of-prod' },
      ],
      vars: { APP_ENV: 'prod' },
    });

    const { code, output } = await deployConfig('dev');

    expect(code, output).toBe(0);
    expect(written()).toMatchObject({
      name: 'example-app-dev',
      routes: [{ pattern: 'app-dev.example.com', custom_domain: true }],
      workers_dev: false,
      preview_urls: false,
      d1_databases: [{ database_name: 'example-app-dev', database_id: 'id-of-dev' }],
      vars: { APP_ENV: 'dev', APP_VERSION: 'v1.0.0', APP_COMMIT: 'abc1234' },
    });
    expect(JSON.stringify(written())).not.toContain('prod');
  });

  test.each([
    ['another kind of resource', { r2_buckets: [] }],
    ['a route of its own', { routes: ['example.com/*'] }],
    ['a command to run', { build: { command: 'anything' } }],
    ['another database', { d1_databases: [{ binding: 'OTHER' }] }],
    ['another variable', { vars: { SOMETHING: 'x' } }],
    ['another secret', { secrets: { required: ['SOMETHING'] } }],
  ])('stops when the version asks for %s', async (_, settings) => {
    bundle(settings);

    const { code, output } = await deployConfig('dev');

    expect(code).not.toBe(0);
    expect(output).toContain('Upgrade');
  });

  test('accepts the settings of this version of the app', async () => {
    bundle();
    writeFileSync(join(dir, 'bundle', 'wrangler.jsonc'), readFileSync('wrangler.jsonc'));

    const { code, output } = await deployConfig('prod', login);

    expect(code, output).toBe(0);
    expect(written().d1_databases[0].database_id).toBe('id-of-prod');
    expect(written().vars).toMatchObject({
      APP_ENV: 'prod',
      ACCESS_TEAM_DOMAIN: 'https://example-team.cloudflareaccess.com',
      ACCESS_AUD: 'audience-of-prod',
    });
    // Wrangler then refuses to publish without it.
    expect(written().secrets).toEqual({ required: ['DATA_KEY'] });
  });

  test('asks for the encryption key only when the version needs it', async () => {
    bundle();
    await deployConfig('prod');
    expect(written()).not.toHaveProperty('secrets');

    // A local copy has a public key in its code.
    bundle({ secrets: { required: ['DATA_KEY'] } });
    await deployConfig('local');
    expect(written()).not.toHaveProperty('secrets');
  });

  // What a version that checks logins asks for.
  const asksForLogin = { vars: { ACCESS_TEAM_DOMAIN: 'https://own.example.com', ACCESS_AUD: 'x' } };
  const login = [
    ...['--audience', 'audience-of-prod'],
    ...['--team', 'https://example-team.cloudflareaccess.com'],
  ];

  test.each(['dev', 'uat', 'prod'])('never writes "local" for %s', async (environment) => {
    bundle({ ...asksForLogin, vars: { ...asksForLogin.vars, APP_ENV: 'local' } });

    const { code, output } = await deployConfig(environment, login);

    expect(code, output).toBe(0);
    expect(written().vars.APP_ENV).toBe(environment);
  });

  test('gives an older version no login settings', async () => {
    bundle();

    await deployConfig('uat', login);

    expect(written().vars).not.toHaveProperty('ACCESS_AUD');
  });

  test('stops when the login settings cannot be found', async () => {
    bundle(asksForLogin);

    const noAudience = await deployConfig('uat', ['--audience', '']);
    const strangeTeam = await deployConfig('uat', ['--audience', 'a', '--team', 'https://x.test']);

    expect(noAudience.code).not.toBe(0);
    expect(noAudience.output).toContain('no --audience');
    expect(strangeTeam.code).not.toBe(0);
    expect(strangeTeam.output).toContain('not the address of a Zero Trust team');
  });
});

// The imitation of "gh api": each answer is a file named after what was asked.
const gh = `#!/usr/bin/env bash
file="$ANSWERS/$(printf '%s' "$2" | tr '/?=&' '____')"
[[ -f $file ]] && cat "$file"
`;
const sha = 'a'.repeat(64);

describe('what may be deployed', () => {
  const answer = (path: string, body: string | object) =>
    writeFileSync(
      join(dir, 'answers', path.replace(/[/?=&]/g, '_')),
      typeof body === 'string' ? body : JSON.stringify(body),
    );
  const pull = (from = 'someone/app', state = 'open') => ({
    state,
    base: { ref: 'main' },
    head: { sha, repo: { full_name: from } },
  });
  const checks = (...results: [string, string | null][]) => ({
    check_runs: results.map(([name, conclusion]) => ({ name, conclusion })),
  });
  const checksPath = `repos/someone/app/commits/${sha}/check-runs?per_page=100`;

  beforeEach(() => {
    mkdirSync(join(dir, 'answers'));
    writeFileSync(join(dir, 'gh'), gh, { mode: 0o755 });
    answer('repos/someone/app/commits/tags/v1.2.0', sha);
    answer('repos/someone/app/pulls/7', pull());
    answer(checksPath, checks(['checks', 'success'], ['e2e', 'success'], ['title', 'success']));
  });

  const resolveIt = (environment: string, what: string, extra: Record<string, string> = {}) =>
    run(resolve('scripts/resolve-deployment.sh'), [], {
      PATH: `${dir}:${process.env.PATH}`,
      ANSWERS: join(dir, 'answers'),
      ENVIRONMENT: environment,
      WHAT: what,
      SOURCE: 'someone/app',
      PRIVATE: 'someone/deploy',
      ...extra,
    });

  test('a version goes to DEV and UAT, and a checked pull request to DEV', async () => {
    const version = await resolveIt('UAT', 'v1.2.0');
    expect(version.code, version.output).toBe(0);
    expect(version.output).toContain(`sha=${sha}\nshort=aaaaaaa\nversion=v1.2.0\nname=uat\n`);

    const request = await resolveIt('DEV', '7');
    expect(request.code, request.output).toBe(0);
    expect(request.output).toContain('version=PR 7\nname=dev\n');
  });

  test('PROD takes only what passed on UAT', async () => {
    const refused = await resolveIt('PROD', 'v1.2.0');
    expect(refused.code).not.toBe(0);
    expect(refused.output).toContain('has not passed the smoke test on UAT');

    answer(`repos/someone/deploy/git/ref/tags/uat-passed/${sha}`, {});
    const accepted = await resolveIt('PROD', 'v1.2.0');
    expect(accepted.code, accepted.output).toBe(0);
  });

  test('"start again" is for DEV and UAT, never for PROD', async () => {
    answer(`repos/someone/deploy/git/ref/tags/uat-passed/${sha}`, {});
    const startAgain = { START_AGAIN: 'true' };

    for (const environment of ['DEV', 'UAT']) {
      expect((await resolveIt(environment, 'v1.2.0', startAgain)).code).toBe(0);
    }
    const refused = await resolveIt('PROD', 'v1.2.0', startAgain);
    expect(refused.code).not.toBe(0);
    expect(refused.output).toContain('PROD is never emptied');
    // What GitHub gives when the box is not ticked.
    expect((await resolveIt('PROD', 'v1.2.0', { START_AGAIN: 'false' })).code).toBe(0);
  });

  test.each([
    ['UAT', '7', 'only DEV takes a pull request'],
    ['DEV', 'v0.3.9', 'cannot be deployed'],
    ['DEV', 'v9.9.9', 'has no version'],
    ['DEV', 'main', 'give a version'],
    ['TEST', 'v1.2.0', 'DEV, UAT or PROD'],
  ])('refuses %s with %s', async (environment, what, reason) => {
    const { code, output } = await resolveIt(environment, what);

    expect(code).not.toBe(0);
    expect(output).toContain(reason);
  });

  test.each([
    ['from a fork', 'repos/someone/app/pulls/7', pull('stranger/app'), 'comes from a fork'],
    ['that is closed', 'repos/someone/app/pulls/7', pull('someone/app', 'closed'), 'not open'],
    ['without end-to-end tests', checksPath, checks(['checks', 'success']), 'have not passed'],
    [
      'with a failing check',
      checksPath,
      checks(['checks', 'success'], ['e2e', 'success'], ['secrets', 'failure']),
      'failing or still running',
    ],
    [
      'with a running check',
      checksPath,
      checks(['checks', 'success'], ['e2e', 'success'], ['secrets', null]),
      'failing or still running',
    ],
  ])('refuses a pull request %s', async (_, path, body, reason) => {
    answer(path, body);

    const { code, output } = await resolveIt('DEV', '7');

    expect(code).not.toBe(0);
    expect(output).toContain(reason);
  });
});

describe('the smoke test', () => {
  let server: Server;
  let open: boolean;
  let version: string;
  let loginState: string;
  let user: string;

  beforeEach(async () => {
    open = false;
    version = 'v1.2.0';
    loginState = 'ok';
    user = 'invented.access';
    server = createServer((request, response) => {
      const known = request.headers['cf-access-client-secret'] === 'invented-secret';
      if (!known && !open) {
        response.writeHead(302, { Location: 'https://team.cloudflareaccess.com/login' });
        return response.end();
      }
      if (request.url === '/api/me') return response.end(JSON.stringify({ login: user }));
      const body = { status: 'ok', database: 'ok', environment: 'uat', version, commit: 'abc1234' };
      response.end(JSON.stringify({ ...body, login: loginState }));
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  });
  afterEach(() => server.close());

  const check = (extra: Record<string, string> = {}) =>
    run(
      resolve('scripts/check-deployment.sh'),
      [`http://127.0.0.1:${(server.address() as AddressInfo).port}`],
      {
        ENVIRONMENT: 'uat',
        VERSION: 'v1.2.0',
        COMMIT: 'abc1234',
        ACCESS_CLIENT_ID: 'invented.access',
        ACCESS_CLIENT_SECRET: 'invented-secret',
        ATTEMPTS: '2',
        DELAY: '0',
        ...extra,
      },
    );

  test('passes when login is required and the expected version answers', async () => {
    const { code, output } = await check();

    expect(code, output).toBe(0);
    expect(output).not.toContain('invented-secret');
  });

  test('fails when the app answers without login', async () => {
    open = true;

    const { code, output } = await check();

    expect(code).not.toBe(0);
    expect(output).toContain('answers without login');
  });

  test('fails when another version answers', async () => {
    version = 'v1.1.0';

    const { code, output } = await check();

    expect(code).not.toBe(0);
    expect(output).toContain('gave up waiting');
  });

  test('passes when the app takes the test token as a user', async () => {
    const { code, output } = await check({ LOGIN: 'true' });

    expect(code, output).toBe(0);
    expect(output).toContain('recognises the test token');
  });

  test.each([
    ['the app cannot check logins', () => (loginState = 'unavailable'), 'reports v1.2.0'],
    ['the app does not recognise the test token', () => (user = 'other'), 'recognises the test'],
  ])('fails when %s', async (_, break_, what) => {
    break_();

    const { code, output } = await check({ LOGIN: 'true' });

    expect(code).not.toBe(0);
    expect(output).toContain(`gave up waiting for: `);
    expect(output).toContain(what);
  });
});

describe('what the app needs to check a login', () => {
  let server: Server;
  let published: string[];
  let redirect: string;

  beforeEach(async () => {
    published = ['app-dev.example.com'];
    redirect = 'https://example-team.cloudflareaccess.com/cdn-cgi/access/login/app';
    // Stands in both for the Cloudflare API and for the protected address.
    server = createServer((request, response) => {
      const url = request.url ?? '';
      if (url.includes('/access/apps')) {
        const result = [{ domain: 'app-dev.example.com', aud: 'audience-of-dev' }];
        return response.end(JSON.stringify({ success: true, result }));
      }
      if (url.includes('/workers/domains')) {
        const result = published.map((hostname) => ({ hostname }));
        return response.end(JSON.stringify({ success: true, result }));
      }
      response.writeHead(302, { Location: redirect });
      response.end();
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  });
  afterEach(() => server.close());

  const script = (name: string, argument: string) => {
    const address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    return run(resolve('scripts', name), [argument], {
      CF_API: address,
      SITE: address,
      CLOUDFLARE_ACCOUNT_ID: 'account',
      CLOUDFLARE_API_TOKEN: 'invented-token',
      ATTEMPTS: '2',
      DELAY: '0',
    });
  };

  test('the audience is that of the application at the address', async () => {
    const found = await script('check-access.sh', 'app-dev.example.com');
    const missing = await script('check-access.sh', 'app.example.com');

    expect(found).toEqual({ code: 0, output: 'audience-of-dev\n' });
    expect(missing.code).not.toBe(0);
    expect(missing.output).toContain('no Access application');
  });

  test('the team is read from where Access sends a visitor', async () => {
    const { code, output } = await script('access-team.sh', 'app-dev.example.com');

    expect({ code, output }).toEqual({
      code: 0,
      output: 'https://example-team.cloudflareaccess.com\n',
    });
  });

  test('an address that is not published yet is not asked for', async () => {
    published = [];

    const { code, output } = await script('access-team.sh', 'app-dev.example.com');

    expect({ code, output }).toEqual({ code: 0, output: '' });
  });

  test('stops when a published address does not ask for a Cloudflare login', async () => {
    redirect = 'https://elsewhere.example.com/login';

    const { code, output } = await script('access-team.sh', 'app-dev.example.com');

    expect(code).not.toBe(0);
    expect(output).toContain('does not send visitors');
  });
});

// Uses a real local database, so it is slower than the rest.
test('the DEV database is emptied only when it holds another migration', async () => {
  bundle();
  const migrations = join(dir, 'bundle', 'migrations');
  writeFileSync(join(migrations, '0001_first.sql'), 'CREATE TABLE kept (id INTEGER PRIMARY KEY);');
  writeFileSync(
    join(migrations, '0002_branch.sql'),
    'CREATE TABLE parent (id INTEGER PRIMARY KEY);\n' +
      'CREATE TABLE child (parent INTEGER REFERENCES parent (id));\n' +
      'INSERT INTO parent VALUES (1);\nINSERT INTO child VALUES (1);',
  );
  expect((await deployConfig('dev')).code).toBe(0);

  const config = ['--config', join(dir, 'run', 'wrangler.json')];
  const local = [...config, '--local', '--persist-to', join(dir, 'state')];
  const wrangler = (...args: string[]) =>
    execFileSync(resolve('node_modules/.bin/wrangler'), [...args, 'DB', ...local], {
      encoding: 'utf8',
      env: { ...process.env, CI: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  const database = (action: string) =>
    run(process.execPath, ['scripts/dev-database.mjs', action, ...local]);
  const apply = async () => {
    wrangler('d1', 'migrations', 'apply');
    expect((await database('record')).code).toBe(0);
  };
  await apply();

  expect((await database('prepare')).output).toContain('is kept');

  appendFileSync(join(migrations, '0002_branch.sql'), '\n-- changed');
  expect((await database('prepare')).output).toContain('Emptying');
  await apply();

  rmSync(join(migrations, '0002_branch.sql'));
  expect((await database('prepare')).output).toContain('Emptying');
  await apply();
  expect((await database('prepare')).output).toContain('is kept');
}, 180_000);