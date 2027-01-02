// The encryption key of a deployment: creating it, and refusing the wrong one. The check runs with the
// real Wrangler on a real local database. Nothing outside this computer is contacted.
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import process from 'node:process';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { localKey } from '../src/server/encryption.ts';

vi.setConfig({ testTimeout: 180_000 });

let dir: string;
beforeEach(() => (dir = mkdtempSync(join(tmpdir(), 'data-key-'))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function run(command: string, args: string[], env: Record<string, string> = {}) {
  return new Promise<{ code: number; output: string }>((done) => {
    const settings = { env: { ...process.env, CI: '1', ...env } };
    execFile(command, args, settings, (error, stdout, stderr) =>
      done({ code: error ? Number(error.code) : 0, output: stdout + stderr }),
    );
  });
}

describe('creating the keys', () => {
  const environments = ['DEV', 'UAT', 'PROD'] as const;
  // The imitation of "gh": a secret of an environment is a file in the folder of that environment.
  const gh = `#!/usr/bin/env bash
for last in "$@"; do [[ \${previous:-} == --env ]] && env=$last; previous=$last; done
case "$1 $2" in
  "repo view") echo "someone/deploy \${VISIBILITY:-PRIVATE}" ;;
  "secret list") ls "$SECRETS/$env" ;;
  "secret set") [[ $env != "\${BROKEN:-}" ]] && cat > "$SECRETS/$env/$3" ;;
  "api repos/"*) test -d "$SECRETS/\${2##*/}" ;;
  *) exit 1 ;;
esac
`;
  const saved = (name: string) => readFileSync(join(dir, 'secrets', name, 'DATA_KEY'), 'utf8');
  const copy = () => join(dir, '.config', 'example-app', 'keep-in-password-manager.txt');
  const create = (env: Record<string, string> = {}) =>
    run(resolve('scripts/create-data-keys.sh'), [join(dir, 'deploy')], {
      PATH: `${join(dir, 'bin')}:${process.env.PATH}`,
      HOME: dir,
      SECRETS: join(dir, 'secrets'),
      ...env,
    });

  beforeEach(() => {
    for (const folder of ['bin', 'deploy', 'secrets/DEV', 'secrets/UAT', 'secrets/PROD']) {
      mkdirSync(join(dir, folder), { recursive: true });
    }
    writeFileSync(join(dir, 'bin', 'gh'), gh, { mode: 0o755 });
    writeFileSync(
      join(dir, 'deploy', 'config.json'),
      JSON.stringify({ name: 'example-app', jurisdiction: 'eu' }),
    );
  });

  test('gives each environment its own, keeps a copy, and shows none', async () => {
    const { code, output } = await create();

    expect(code, output).toBe(0);
    const keys = environments.map(saved);
    expect(new Set(keys).size).toBe(3);
    for (const key of keys) {
      expect(Buffer.from(key, 'base64')).toHaveLength(32);
      expect(output).not.toContain(key);
    }
    expect(readFileSync(copy(), 'utf8')).toBe(
      environments.map((name, index) => `DATA_KEY_${name}=${keys[index]}\n`).join(''),
    );
    expect(statSync(copy()).mode & 0o777).toBe(0o600);
  });

  test('run again, never replaces one', async () => {
    await create();
    const before = [...environments.map(saved), readFileSync(copy(), 'utf8')];

    const again = await create();
    expect(again.code, again.output).toBe(0);
    expect([...environments.map(saved), readFileSync(copy(), 'utf8')]).toEqual(before);

    // Also without the copy, for example once it is in the password manager.
    rmSync(copy());
    const without = await create();
    expect(without.code, without.output).toBe(0);
    expect(without.output).toContain('Make sure that your password manager has it');
    expect(environments.map(saved)).toEqual(before.slice(0, 3));
  });

  test('uses the copy again after a failure halfway', async () => {
    const broken = await create({ BROKEN: 'UAT' });
    expect(broken.code).not.toBe(0);
    const [dev, uat] = readFileSync(copy(), 'utf8').trim().split('\n');

    expect((await create()).code).toBe(0);

    expect(`DATA_KEY_DEV=${saved('DEV')}`).toBe(dev);
    expect(`DATA_KEY_UAT=${saved('UAT')}`).toBe(uat);
  });

  test('creates none for a public repository, or when an environment is missing', async () => {
    const open = await create({ VISIBILITY: 'PUBLIC' });
    expect(open.code).not.toBe(0);
    expect(open.output).toContain('not private');

    rmSync(join(dir, 'secrets/PROD'), { recursive: true });
    const missing = await create();
    expect(missing.code).not.toBe(0);
    expect(missing.output).toContain('has no PROD environment');
    expect(() => saved('DEV')).toThrow();
    expect(() => readFileSync(copy())).toThrow();
  });
});

test('a deployment goes on only with the key that the database was encrypted with', async () => {
  const config = join(dir, 'wrangler.json');
  const migrations = relative(dir, resolve('migrations'));
  const database = { binding: 'DB', database_name: 'example', database_id: 'example' };
  const write = (environment: string) =>
    writeFileSync(
      config,
      JSON.stringify({
        ...{ name: 'example', compatibility_date: '2026-12-17', vars: { APP_ENV: environment } },
        d1_databases: [{ ...database, migrations_dir: migrations }],
      }),
    );
  write('uat');
  const local = ['--config', config, '--local', '--persist-to', join(dir, 'state')];
  const key = (action: string, DATA_KEY: string) =>
    run(process.execPath, ['scripts/data-key.mjs', action, ...local], { DATA_KEY });
  const [right, wrong] = [1, 2].map(() => randomBytes(32).toString('base64')) as [string, string];

  // A new database, still without tables. Its first key decides.
  const first = await key('check', right);
  expect(first, first.output).toMatchObject({ code: 0 });
  expect(first.output).toContain('Nothing is encrypted');
  const wrangler = resolve('node_modules/.bin/wrangler');
  expect((await run(wrangler, ['d1', 'migrations', 'apply', 'DB', ...local])).code).toBe(0);
  const remembered = await key('remember', right);
  expect(remembered, remembered.output).toMatchObject({ code: 0 });

  // These only read, so they can run side by side.
  const [again, twice, other, missing, short, open] = await Promise.all([
    key('check', right),
    key('remember', right),
    key('check', wrong),
    key('check', ''),
    key('check', 'c2hvcnQ='),
    key('check', localKey),
  ]);
  for (const good of [again, twice]) {
    expect(good, good.output).toMatchObject({ code: 0 });
    expect(good.output).toContain('is the right one');
  }
  expect(other.code).not.toBe(0);
  expect(other.output).toContain('not the key that this database was encrypted with');
  for (const bad of [missing, short]) {
    expect(bad.code).not.toBe(0);
    expect(bad.output).toContain('no valid DATA_KEY');
  }
  expect(open.code).not.toBe(0);
  expect(open.output).toContain('public key of local copies');
  for (const { output } of [again, twice, other, short, open]) {
    for (const value of [right, wrong, 'c2hvcnQ=', localKey]) expect(output).not.toContain(value);
  }
});