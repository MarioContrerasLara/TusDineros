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

function deployConfig(environment: string) {
  return run(process.execPath, [
    'scripts/deploy-config.mjs',
    ...['--config', join(dir, 'config.json'), '--environment', environment],
    ...['--version', 'v1.0.0', '--commit', 'abc1234', '--database-id', `id-of-${environment}`],
    ...['--bundle', join(dir, 'bundle'), '--output', join(dir, 'run', 'wrangler.json')],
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
  ])('stops when the version asks for %s', async (_, settings) => {
    bundle(settings);

    const { code, output } = await deployConfig('dev');

    expect(code).not.toBe(0);
    expect(output).toContain('Upgrade');
  });

  test('accepts the settings of this version of the app', async () => {
    bundle();
    writeFileSync(join(dir, 'bundle', 'wrangler.jsonc'), readFileSync('wrangler.jsonc'));

    const { code, output } = await deployConfig('prod');

    expect(code, output).toBe(0);
    expect(written().d1_databases[0].database_id).toBe('id-of-prod');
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

  const resolveIt = (environment: string, what: string) =>
    run(resolve('scripts/resolve-deployment.sh'), [], {
      PATH: `${dir}:${process.env.PATH}`,
      ANSWERS: join(dir, 'answers'),
      ENVIRONMENT: environment,
      WHAT: what,
      SOURCE: 'someone/app',
      PRIVATE: 'someone/deploy',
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

  beforeEach(async () => {
    open = false;
    version = 'v1.2.0';
    server = createServer((request, response) => {
      const known = request.headers['cf-access-client-secret'] === 'invented-secret';
      if (!known && !open) {
        response.writeHead(302, { Location: 'https://team.cloudflareaccess.com/login' });
        return response.end();
      }
      const body = { status: 'ok', database: 'ok', environment: 'uat', version, commit: 'abc1234' };
      response.end(JSON.stringify(body));
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  });
  afterEach(() => server.close());

  const check = () =>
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