// Runs the setup script against imitations of Cloudflare and GitHub. Nothing real is contacted.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { statSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { afterEach, beforeEach, expect, test } from 'vitest';

const script = resolve('scripts/bootstrap-cloudflare.sh');
const account = 'a'.repeat(32);
const bootstrapToken = 'invented-bootstrap-token';

// The imitation of "gh": secrets become files in $GHDIR, and those of an environment in
// $ENVDIR/NAME, which exists once the environment does.
const gh = `#!/usr/bin/env bash
env=""
previous=""
for argument in "$@"; do
  [[ $previous == --env ]] && env=$argument
  previous=$argument
done
secrets=\${env:+$ENVDIR/$env}
secrets=\${secrets:-$GHDIR}
case "$1 $2" in
  "auth status") exit 0 ;;
  "repo view") echo "someone/deploy \${REPO_VISIBILITY:-PRIVATE}" ;;
  "secret list") ls "$secrets" ;;
  "secret set") cat > "$secrets/$3" ;;
  "api -X") mkdir -p "$ENVDIR/\${4##*/}" ;;
  "api repos/"*) test -d "$ENVDIR/\${2##*/}" ;;
  *) exit 1 ;;
esac
`;

type Named = { id: string; name: string };
type Policy = { resources: Record<string, string>; permission_groups: { id: string }[] };
let cloudflare: {
  r2Enabled: boolean;
  buckets: { name: string; jurisdiction: string }[];
  tokens: Named[];
  services: Named[];
  requests: string[];
  policies: Record<string, Policy[]>;
};
let server: Server;
let dir: string;

function answer(
  method: string,
  path: string,
  body: { name: string; policies: Policy[] },
  jurisdiction: string,
) {
  if (path.startsWith('/zones?name=')) {
    return path.startsWith('/zones?name=example.com&') ? [{ id: 'zone-1' }] : [];
  }
  if (path === '/tokens/verify') return { id: 'bootstrap' };
  if (path === '/r2/buckets') {
    if (!cloudflare.r2Enabled) return undefined;
    if (method === 'GET') return { buckets: cloudflare.buckets };
    cloudflare.buckets.push({ name: body.name, jurisdiction });
    return {};
  }
  if (path === '/tokens/permission_groups') {
    const names = [
      'D1 Read',
      'D1 Write',
      'Access: Apps and Policies Read',
      'Access: Apps and Policies Write',
      'Access: Organizations, Identity Providers, and Groups Read',
      'Access: Organizations, Identity Providers, and Groups Write',
      'Access: Service Tokens Read',
      'Workers Scripts Write',
    ];
    const groups = names.map((name) => ({
      id: name,
      name,
      scopes: ['com.cloudflare.api.account'],
    }));
    for (const name of ['Workers Routes Write', 'Zone Read']) {
      groups.push({ id: name, name, scopes: ['com.cloudflare.api.account.zone'] });
    }
    const bucket = 'Workers R2 Storage Bucket Item Write';
    return [...groups, { id: bucket, name: bucket, scopes: ['com.cloudflare.edge.r2.bucket'] }];
  }
  if (path === '/tokens') {
    if (method === 'GET') return cloudflare.tokens;
    const token = { id: `id-${body.name}`, name: body.name };
    cloudflare.tokens.push(token);
    cloudflare.policies[body.name] = body.policies;
    return { ...token, value: `secret-value-${body.name}` };
  }
  if (path.startsWith('/tokens/')) return method === 'PUT' ? 'secret-value-new' : {};
  if (path.startsWith('/access/service_tokens/') && path.endsWith('/rotate')) {
    const name = path.split('/')[3]!.replace('id-', '');
    return { client_id: `${name}.access`, client_secret: `renewed-secret-of-${name}` };
  }
  if (path === '/access/service_tokens') {
    if (method === 'GET') return cloudflare.services;
    const service = { id: `id-${body.name}`, name: body.name };
    cloudflare.services.push(service);
    return {
      ...service,
      client_id: `${body.name}.access`,
      client_secret: `secret-of-${body.name}`,
    };
  }
  return undefined;
}

beforeEach(async () => {
  cloudflare = {
    r2Enabled: true,
    buckets: [],
    tokens: [],
    services: [],
    requests: [],
    policies: {},
  };
  server = createServer((request, response) => {
    let data = '';
    request.on('data', (chunk) => (data += chunk));
    request.on('end', () => {
      const url = new URL(request.url!, 'http://localhost');
      const path = url.pathname.startsWith('/accounts/')
        ? (url.pathname.split(account)[1] ?? '')
        : url.pathname + url.search;
      cloudflare.requests.push(`${request.method} ${path}`);
      const authorized = request.headers.authorization === `Bearer ${bootstrapToken}`;
      const jurisdiction = String(request.headers['cf-r2-jurisdiction']);
      const result = authorized
        ? answer(request.method!, path, JSON.parse(data || '{}'), jurisdiction)
        : undefined;
      response.end(JSON.stringify({ success: result !== undefined, errors: [], result }));
    });
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));

  dir = mkdtempSync(join(tmpdir(), 'setup-'));
  for (const folder of ['bin', 'secrets', 'environments', 'deploy']) mkdirSync(join(dir, folder));
  writeFileSync(join(dir, 'bin', 'gh'), gh, { mode: 0o755 });
  configure({ name: 'example-app', jurisdiction: 'eu', domains });
});

afterEach(() => {
  server.close();
  rmSync(dir, { recursive: true, force: true });
});

const domains = {
  dev: 'app-dev.example.com',
  uat: 'app-uat.example.com',
  prod: 'app.example.com',
};

function configure(config: object) {
  writeFileSync(join(dir, 'deploy', 'config.json'), JSON.stringify(config));
}

function setup(env: Record<string, string> = {}) {
  return new Promise<{ code: number; output: string }>((done) => {
    const child = execFile(
      script,
      [join(dir, 'deploy')],
      {
        env: {
          PATH: `${join(dir, 'bin')}:${process.env.PATH}`,
          HOME: dir,
          GHDIR: join(dir, 'secrets'),
          ENVDIR: join(dir, 'environments'),
          CF_API: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
          BOOTSTRAP_TOKEN: bootstrapToken,
          CLOUDFLARE_ACCOUNT_ID: account,
          REVOKE: 'n',
          ...env,
        },
      },
      (error, stdout, stderr) =>
        done({ code: error ? Number(error.code) : 0, output: stdout + stderr }),
    );
    child.stdin!.end();
  });
}

const secrets = () => readdirSync(join(dir, 'secrets')).sort();
const secret = (name: string) => readFileSync(join(dir, 'secrets', name), 'utf8');
const environmentSecret = (environment: string, name: string) =>
  readFileSync(join(dir, 'environments', environment, name), 'utf8');
const privateFile = () => join(dir, '.config', 'example-app', 'keep-in-password-manager.txt');

test('creates what a deployment needs, without showing any secret', async () => {
  const { code, output } = await setup();

  expect(code, output).toBe(0);
  expect(secrets()).toEqual([
    'CLOUDFLARE_ACCOUNT_ID',
    'CLOUDFLARE_APPLY_TOKEN',
    'CLOUDFLARE_PLAN_TOKEN',
    'R2_ACCESS_KEY_ID',
    'R2_SECRET_ACCESS_KEY',
    'STATE_PASSPHRASE',
  ]);
  expect(cloudflare.buckets).toEqual([{ name: 'example-app-state', jurisdiction: 'eu' }]);
  expect(cloudflare.tokens.map((token) => token.name)).toEqual([
    'example-app-plan',
    'example-app-apply',
    'example-app-state',
    'example-app-deploy',
  ]);
  for (const [environment, service] of [
    ['DEV', 'example-app-test-a'],
    ['UAT', 'example-app-test-b'],
    ['PROD', 'example-app-prod-health'],
  ] as const) {
    expect(environmentSecret(environment, 'CLOUDFLARE_DEPLOY_TOKEN')).toBe(
      'secret-value-example-app-deploy',
    );
    expect(environmentSecret(environment, 'ACCESS_CLIENT_ID')).toBe(`${service}.access`);
    expect(environmentSecret(environment, 'ACCESS_CLIENT_SECRET')).toBe(`secret-of-${service}`);
    const key = environmentSecret(environment, 'DATA_KEY');
    expect(readFileSync(privateFile(), 'utf8')).toContain(`DATA_KEY_${environment}=${key}\n`);
    expect(output).not.toContain(key);
  }
  const [onAccount, onZone] = cloudflare.policies['example-app-deploy']!;
  expect(onAccount!.permission_groups.map((group) => group.id)).toEqual([
    'Workers Scripts Write',
    'D1 Write',
    'Access: Apps and Policies Read',
  ]);
  expect(onZone!.resources).toEqual({ 'com.cloudflare.api.account.zone.zone-1': '*' });
  expect(cloudflare.services).toHaveLength(3);
  expect(secret('R2_SECRET_ACCESS_KEY')).toBe(
    createHash('sha256').update('secret-value-example-app-state').digest('hex'),
  );
  for (const value of [bootstrapToken, 'secret-', secret('STATE_PASSPHRASE')]) {
    expect(output).not.toContain(value);
  }
  expect(statSync(privateFile()).mode & 0o777).toBe(0o600);
  expect(readFileSync(privateFile(), 'utf8')).toContain('example-app-test-a_secret=');
}, 30_000);

test('changes nothing when run again', async () => {
  await setup();
  const before = secrets().map(secret);
  const keys = () => ['DEV', 'UAT', 'PROD'].map((name) => environmentSecret(name, 'DATA_KEY'));
  const keysBefore = keys();
  cloudflare.requests = [];

  const { code, output } = await setup();

  expect(code, output).toBe(0);
  expect(secrets().map(secret)).toEqual(before);
  expect(keys()).toEqual(keysBefore);
  expect(cloudflare.requests.filter((request) => !request.startsWith('GET'))).toEqual([]);
}, 30_000);

test('renews only the test secrets it no longer has', async () => {
  for (const name of ['test-a', 'test-b', 'prod-health']) {
    cloudflare.services.push({ id: `id-example-app-${name}`, name: `example-app-${name}` });
  }
  mkdirSync(join(dir, '.config', 'example-app'), { recursive: true });
  writeFileSync(privateFile(), 'example-app-test-a_id=kept-id\nexample-app-test-a_secret=kept\n');

  const { code, output } = await setup();

  expect(code, output).toBe(0);
  expect(environmentSecret('DEV', 'ACCESS_CLIENT_SECRET')).toBe('kept');
  expect(environmentSecret('UAT', 'ACCESS_CLIENT_SECRET')).toBe(
    'renewed-secret-of-example-app-test-b',
  );
  expect(cloudflare.requests.filter((request) => request.endsWith('/rotate'))).toHaveLength(2);
  expect(output).not.toContain('renewed-secret');
}, 30_000);

test('names a domain that is in no zone of the account', async () => {
  configure({
    name: 'example-app',
    jurisdiction: 'eu',
    domains: { ...domains, prod: 'app.example.org' },
  });

  const { code, output } = await setup();

  expect(code).not.toBe(0);
  expect(output).toContain('holds app.example.org');
  expect(secrets()).toEqual([]);
}, 30_000);

test('refuses a public repository', async () => {
  const { code, output } = await setup({ REPO_VISIBILITY: 'PUBLIC' });

  expect(code).not.toBe(0);
  expect(output).toContain('not private');
  expect(cloudflare.requests).toEqual([]);
}, 30_000);

test('names a missing setting before contacting anything', async () => {
  configure({ jurisdiction: 'eu' });

  const { code, output } = await setup();

  expect(code).not.toBe(0);
  expect(output).toContain('has no "name"');
  expect(cloudflare.requests).toEqual([]);
}, 30_000);

test('creates nothing while R2 is off', async () => {
  cloudflare.r2Enabled = false;

  const { code } = await setup();

  expect(code).not.toBe(0);
  expect(secrets()).toEqual([]);
  expect(existsSync(privateFile())).toBe(false);
}, 30_000);

test('never invents a passphrase for a state that already exists', async () => {
  cloudflare.buckets.push({ name: 'example-app-state', jurisdiction: 'eu' });

  const refused = await setup();
  expect(refused.code).not.toBe(0);
  expect(secrets()).not.toContain('STATE_PASSPHRASE');

  const passphrase = 'an-invented-passphrase-of-enough-length';
  const accepted = await setup({ STATE_PASSPHRASE: passphrase });
  expect(accepted.code, accepted.output).toBe(0);
  expect(secret('STATE_PASSPHRASE')).toBe(passphrase);
}, 30_000);