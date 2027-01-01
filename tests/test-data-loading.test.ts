// Loads the test data with the real Wrangler into a real local database, with the real migrations.
// Slower than the rest, so it only holds what the other tests cannot show, and the slowest run side
// by side.
import { execFile } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import process from 'node:process';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { idOf } from '../test-data/random.ts';
import { casesOf, testData } from '../test-data/sql.ts';

vi.setConfig({ testTimeout: 180_000, hookTimeout: 180_000 });

const main = idOf(1, 'main');
const owner = "owner.it's+tests@example.com";

let dir: string;
beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'loading-'));
  writeFileSync(join(dir, 'test-data.sql'), testData(1));
  // As somebody could type it. The app compares it in lowercase.
  const invited = [" Owner.It's+Tests@Example.com ", 'second@example.com'];
  writeFileSync(
    join(dir, 'config.json'),
    JSON.stringify({ invited_emails: { dev: invited, uat: invited, prod: invited } }),
  );
  const { code, output } = await migrate(copy('migrated', 'dev', false));
  expect(code, output).toBe(0);
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

function run(command: string, args: string[], env: Record<string, string> = {}) {
  return new Promise<{ code: number; output: string }>((done) => {
    execFile(command, args, { env: { ...process.env, CI: '1', ...env } }, (error, stdout, stderr) =>
      done({ code: error ? Number(error.code) : 0, output: stdout + stderr }),
    );
  });
}

// A database of its own for each test, already migrated, with the configuration of an environment.
function copy(name: string, environment: string, migrated = true) {
  const config = join(dir, `${name}.json`);
  const state = join(dir, name);
  if (migrated) cpSync(join(dir, 'migrated'), state, { recursive: true });
  writeFileSync(
    config,
    JSON.stringify({
      name: 'example',
      compatibility_date: '2026-12-17',
      d1_databases: [
        {
          ...{ binding: 'DB', database_name: 'example', database_id: 'example' },
          migrations_dir: relative(dir, resolve('migrations')),
        },
      ],
      vars: { APP_ENV: environment },
    }),
  );
  return { config, state, local: ['--config', config, '--local', '--persist-to', state] };
}
type Copy = ReturnType<typeof copy>;

const migrate = ({ local }: Copy) =>
  run(resolve('node_modules/.bin/wrangler'), ['d1', 'migrations', 'apply', 'DB', ...local]);
const loading = (action: string, { local }: Copy, env?: Record<string, string>) => {
  const files = ['--file', join(dir, 'test-data.sql'), '--settings', join(dir, 'config.json')];
  const given = action === 'load' ? [...local, ...files] : local;
  return run(process.execPath, ['scripts/test-data.mjs', action, ...given], env);
};

// Reads or changes the same database without Wrangler, which is much faster.
function directly<T>({ state }: Copy, use: (database: DatabaseSync) => T) {
  const folder = join(state, 'v3/d1/miniflare-D1DatabaseObject');
  const file = readdirSync(folder).find((name) => /^[0-9a-f]{64}\.sqlite$/.test(name));
  const database = new DatabaseSync(join(folder, file ?? 'missing'));
  try {
    return use(database);
  } finally {
    database.close();
  }
}
const usersIn = (place: Copy) =>
  directly(place, (database) => database.prepare('SELECT * FROM users ORDER BY id').all());
const typeByHand = (place: Copy) =>
  directly(place, (database) =>
    database.exec(`
      INSERT INTO users (id, login) VALUES ('Old-Record', '${owner.replace("'", "''")}');
      INSERT INTO users (id, login) VALUES ('token', 'invented.access');
      INSERT INTO users (id, login) VALUES ('typed', 'typed-by-hand@example.com');`),
  );

const catalogue = casesOf(1)
  .flatMap(({ rows }) => rows)
  .filter(({ table }) => table === 'users')
  .map(({ values }) => (values.id === main ? { ...values, login: owner } : values))
  .sort((a, b) => (String(a.id) < String(b.id) ? -1 : 1));

test.concurrent(
  'fills once, keeps what was there, and gives "main" the address that signs in',
  async () => {
    const dev = copy('filled', 'dev');
    typeByHand(dev);
    const summary = join(dir, 'summary.md');

    const first = await loading('load', dev, { GITHUB_STEP_SUMMARY: summary });

    expect(first.code, first.output).toBe(0);
    const users = usersIn(dev);
    const logins = new Map(users.map((user) => [user.id, user.login]));
    expect(users).toHaveLength(catalogue.length + 3);
    expect(users).toEqual(expect.arrayContaining(catalogue));
    expect(logins.get('Old-Record')).toBe('replaced-old-record@example.com');
    expect(logins.get('token')).toBe('invented.access');
    expect(logins.get('typed')).toBe('typed-by-hand@example.com');

    const shown = readFileSync(summary, 'utf8');
    for (const { name } of casesOf(1)) expect(shown).toContain(`\`${name}\``);
    expect(shown).toContain(`| users | ${users.length} | ${catalogue.length} |`);

    const second = await loading('load', dev);

    expect(second.code, second.output).toBe(0);
    expect(second.output).toContain('Nothing was added');
    expect(usersIn(dev)).toEqual(users);
    expect((first.output + shown + second.output).toLowerCase()).not.toContain('owner');
  },
);

test.concurrent.each(['dev', 'uat'])(
  'starting again in %s gives the same as an empty database',
  async (environment) => {
    const place = copy(`again-${environment}`, environment);
    typeByHand(place);

    const emptied = await loading('empty', place);
    expect(emptied.code, emptied.output).toBe(0);
    expect(() => usersIn(place)).toThrow('no such table');
    expect((await migrate(place)).code).toBe(0);
    const { code, output } = await loading('load', place);

    expect(code, output).toBe(0);
    expect(usersIn(place)).toEqual(catalogue);
  },
);

describe('refuses', () => {
  test.each([
    ['load', 'prod'],
    ['empty', 'prod'],
    ['load', 'something else'],
  ])('to %s in %s, even when asked to', async (action, environment) => {
    const place = copy(`refused-${action}-${environment}`, environment);
    typeByHand(place);
    const before = usersIn(place);

    const { code, output } = await loading(action, place);

    expect(code).not.toBe(0);
    expect(output).toContain('never for PROD');
    expect(usersIn(place)).toEqual(before);
  });

  // The other script that can empty a database. It stays for DEV alone.
  test('to empty UAT because of an abandoned branch', async () => {
    const args = ['prepare', ...copy('not-dev', 'uat').local];

    const { code, output } = await run(process.execPath, ['scripts/dev-database.mjs', ...args]);

    expect(code).not.toBe(0);
    expect(output).toContain('only for the DEV database');
  });

  test('a config.json that it cannot use, without showing what is in it', async () => {
    const uat = copy('broken', 'uat');
    for (const content of [`{"invited_emails": {"uat": ["${owner}"`, '{}']) {
      writeFileSync(join(dir, 'broken-config.json'), content);
      const { code, output } = await run(process.execPath, [
        ...['scripts/test-data.mjs', 'load', ...uat.local],
        ...['--file', join(dir, 'test-data.sql'), '--settings', join(dir, 'broken-config.json')],
      ]);

      expect(code).not.toBe(0);
      expect(output).toContain('config.json');
      expect(output).not.toContain('owner');
    }
    expect(usersIn(uat)).toEqual([]);
  });
});

test('a version without test data is left as it is', async () => {
  const args = ['load', ...copy('older', 'dev').local, '--file', join(dir, 'missing.sql')];

  const { code, output } = await run(process.execPath, ['scripts/test-data.mjs', ...args]);

  expect({ code, output }).toEqual({ code: 0, output: 'This version has no test data.\n' });
});