// What the generator writes, and that the deployment never creates or loads it for PROD.
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { longestName } from '../src/domain/accounts.ts';
import { nameOfListed } from '../src/domain/institutions.ts';
import type { Feature } from '../test-data/case.ts';
import { features } from '../test-data/cases/index.ts';
import { users } from '../test-data/cases/users.ts';
import { idOf, randomFor } from '../test-data/random.ts';
import { casesOf, testData } from '../test-data/sql.ts';

// Seed 1 is the one in use. The others find what only goes wrong with some data.
const seeds = Array.from({ length: 51 }, (_, index) => index + 1);

// A new database with the real migrations.
function emptyDatabase() {
  const database = new DatabaseSync(':memory:');
  const files = readdirSync('migrations').filter((file) => file.endsWith('.sql'));
  for (const file of files.sort()) database.exec(readFileSync(join('migrations', file), 'utf8'));
  return database;
}

function filledDatabase(seed: number, some?: Feature[]) {
  const database = emptyDatabase();
  database.exec(testData(seed, some));
  return database;
}

// What D1 counts as written: each row once for its table, and once more for every index.
function writtenRows(database: DatabaseSync) {
  const tables = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all();
  return tables.reduce((sum, { name }) => {
    const rows = database.prepare(`SELECT count(*) AS n FROM "${name}"`).get();
    const indexes = database.prepare('SELECT count(*) AS n FROM pragma_index_list(?)').get(name!);
    return sum + Number(rows?.n) * (1 + Number(indexes?.n));
  }, 0);
}

describe('the generated data', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test('is the same every time, whatever the day', () => {
    vi.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('this would give other data every time');
    });
    vi.useFakeTimers({ now: new Date('2030-01-01') });
    const first = testData(1);
    vi.setSystemTime(new Date('2040-06-15'));

    expect(testData(1)).toBe(first);
    expect(testData(2)).not.toBe(first);
  });

  // If this fails, every deployment would add a second copy of the data next to the first.
  test('keeps its IDs from one version to the next', () => {
    expect(idOf(1, 'main')).toBe('fe818e6a-3533-4846-a47e-b9ab67e9153d');
  });

  test('has every case of the specification', () => {
    const names = casesOf(1).map(({ name }) => name);

    expect(names).toEqual(
      expect.arrayContaining([
        ...['main', 'empty', 'long-login', 'special-characters', 'long-ago'],
        ...['random-1', 'random-2', 'random-3', 'random-4', 'random-5'],
      ]),
    );
    const rows = filledDatabase(1).prepare('SELECT login, created_at FROM users').all();
    const logins = rows.map((row) => String(row.login));
    for (const { name } of users(1)) {
      expect(logins.filter((login) => login.startsWith(name))).toHaveLength(1);
    }
    expect(Math.max(...logins.map((login) => login.length))).toBe(254);
    expect(logins).toContain("special-characters.it's+test@example.com");
    expect(rows.map((row) => String(row.created_at)).sort()[0]).toMatch(/^2015-/);
  });

  test.each(seeds)('follows the rules with seed %i', (seed) => {
    const cases = casesOf(seed);
    const rows = cases.flatMap((item) => item.rows);
    const ids = rows.map(({ values }) => values.id);
    const logins = rows.flatMap(({ values }) => (values.login ? [String(values.login)] : []));

    expect(new Set(cases.map(({ name }) => name)).size).toBe(cases.length);
    expect(new Set(ids).size).toBe(rows.length);
    expect(new Set(logins).size).toBe(logins.length);
    for (const login of logins) expect(login).toMatch(/^[^@]{1,64}@([a-z]+\.)*example\.com$/);

    // The database takes all of it. A row that it skipped would be missing from the count.
    const database = filledDatabase(seed);
    for (const table of new Set(rows.map((row) => row.table))) {
      const stored = database.prepare(`SELECT count(*) AS n FROM ${table}`).get();
      expect(stored?.n).toBe(rows.filter((row) => row.table === table).length);
    }
    // All environments together may write 100,000 a day. Above that PROD stops too.
    expect(writtenRows(database)).toBeLessThan(20_000);
  });

  test('counts a user as three written rows, because users have two indexes', () => {
    const oneUser: Feature = (seed) => users(seed).slice(0, 1);

    expect(writtenRows(filledDatabase(1, [oneUser])) - writtenRows(emptyDatabase())).toBe(3);
  });

  test('does not change when a case is added', () => {
    // Takes random numbers of its own, before all the others.
    const added: Feature = (seed) => {
      const joined = randomFor(seed, 'added').moment('2020-01-01', '2021-01-01');
      const values = { id: idOf(seed, 'added'), login: 'added@example.com', created_at: joined };
      return [{ name: 'added', rows: [{ table: 'users', values }] }];
    };

    const [first, ...others] = casesOf(1, [added, ...features]);

    expect(first?.name).toBe('added');
    expect(others).toEqual(casesOf(1));
  });

  test('only adds what is missing', () => {
    const database = filledDatabase(1);
    const all = () => database.prepare('SELECT * FROM users ORDER BY id').all();
    database.exec("UPDATE users SET base_currency = 'USD' WHERE login = 'long-ago@example.com'");
    const before = all();
    database.exec("DELETE FROM users WHERE login = 'empty@example.com'");

    database.exec(testData(1));

    expect(all()).toEqual(before);
  });

  test('marks what must be encrypted, and contains none of it readable', () => {
    const file = testData(1);
    const marks = [...file.matchAll(/'encrypt:([a-z_.]+):([0-9a-f-]{36}):([A-Za-z0-9+/=]*)'/g)];
    const texts = marks.map(([, , , text]) => Buffer.from(text!, 'base64').toString());

    expect(new Set(marks.map(([, column]) => column))).toEqual(
      new Set(['institutions.name', 'accounts.name', 'accounts.last_four']),
    );
    expect(Math.max(...texts.map((text) => text.length))).toBe(longestName);
    for (const text of ['Village bank', 'Holidays', '4821']) {
      expect(texts).toContain(text);
      expect(file).not.toContain(`'${text}'`);
    }
  });

  test.each(seeds)('gives accounts that follow the rules of the app with seed %i', (seed) => {
    const database = filledDatabase(seed);
    const rows = (sql: string) => database.prepare(sql).all();

    // An investment account pays from cash, and both are open.
    expect(
      rows(`SELECT 1 FROM accounts a JOIN accounts cash ON cash.id = a.cash_account_id
        WHERE cash.type <> 'cash' OR (a.closed_at IS NULL AND cash.closed_at IS NOT NULL)`),
    ).toEqual([]);
    expect(
      rows(`SELECT 1 FROM accounts WHERE type NOT IN ('investments', 'cash', 'savings')`),
    ).toEqual([]);
    // Nobody has the same listed bank twice, and a random user has one to three.
    const banks = rows(`SELECT login, count(*) AS banks, count(DISTINCT i.listed) AS different
      FROM institutions i JOIN users ON users.id = i.user_id
      WHERE i.listed IS NOT NULL GROUP BY login`);
    for (const { banks: n, different } of banks) expect(different).toBe(n);
    const random = banks.filter(({ login }) => String(login).startsWith('random-'));
    expect(random).toHaveLength(5);
    for (const { banks: n } of random) expect([1, 2, 3]).toContain(n);
    for (const { listed } of rows('SELECT listed FROM institutions WHERE listed IS NOT NULL')) {
      expect(nameOfListed(String(listed))).toBeDefined();
    }
  });

  test('is a file that D1 accepts', () => {
    for (const statement of testData(1).split(/;\n/)) {
      expect(Buffer.byteLength(statement)).toBeLessThan(100_000);
      expect(statement).not.toMatch(/^(BEGIN|COMMIT)/m);
    }
  });
});

describe('the deployment', () => {
  const workflow = readFileSync('.github/workflows/deploy-app.yml', 'utf8');

  // Enough to read a file that we write ourselves, so no package is needed for it.
  const jobs = workflow.split(/^ {2}(?=[a-z]+:$)/m);
  const stepsOf = (job: string) =>
    (jobs.find((text) => text.startsWith(`${job}:\n`)) ?? '').split(/^ {6}- /m).slice(1);
  const build = stepsOf('build').filter((step) => step.includes('test-data'));
  const deploy = stepsOf('deploy').filter((step) => step.includes('test-data'));

  // Works out the "if" of a step. A step without one always runs.
  function environmentsOf(step: string | undefined, startAgain: boolean) {
    const condition = (/^ +if: (.+)$/m.exec(step ?? '')?.[1] ?? 'true')
      .replaceAll('needs.resolve.outputs.name', 'name')
      .replaceAll('inputs.start-again', 'startAgain');
    const runs = new Function('name', 'startAgain', `return ${condition};`);
    return ['dev', 'uat', 'prod'].filter((name) => runs(name, startAgain));
  }

  test('does not create test data for PROD', () => {
    expect(build).toHaveLength(1);
    expect(environmentsOf(build[0], false)).toEqual(['dev', 'uat']);
    expect(environmentsOf(build[0], true)).toEqual(['dev', 'uat']);
  });

  test('does not load test data into PROD, nor empty it', () => {
    const [empty, load, ...others] = deploy;

    expect(empty).toContain('test-data.mjs empty');
    expect(environmentsOf(empty, false)).toEqual([]);
    expect(environmentsOf(empty, true)).toEqual(['dev', 'uat']);
    expect(load).toContain('test-data.mjs load');
    expect(environmentsOf(load, false)).toEqual(['dev', 'uat']);
    expect(environmentsOf(load, true)).toEqual(['dev', 'uat']);
    expect(others).toEqual([]);
  });

  test('empties before the migrations, and fills after them', () => {
    const order = stepsOf('deploy')
      .map((step) => /test-data\.mjs \w+|migrations apply|"\$WRANGLER" deploy/.exec(step)?.[0])
      .filter(Boolean);

    expect(order.slice(0, 4)).toEqual([
      'test-data.mjs empty',
      'migrations apply',
      'test-data.mjs load',
      '"$WRANGLER" deploy',
    ]);
  });

  test('checks the key after emptying, and before anything else changes', () => {
    const order = stepsOf('deploy')
      .map((step) => /(data-key|dev-database|test-data)\.mjs \w+|migrations apply/.exec(step)?.[0])
      .filter(Boolean);

    expect(order).toEqual([
      'test-data.mjs empty',
      'dev-database.mjs prepare',
      'data-key.mjs check',
      'migrations apply',
      'dev-database.mjs record',
      'data-key.mjs remember',
      'test-data.mjs load',
    ]);
  });

  test('gives the key only to the job that publishes', () => {
    const withKey = jobs.filter((job) => job.includes('secrets.DATA_KEY'));

    expect(withKey.map((job) => job.split(':')[0])).toEqual(['deploy']);
  });

  test('never runs the generator where the Cloudflare token is', () => {
    expect(stepsOf('build').join()).not.toContain('secrets.');
    expect(stepsOf('deploy').join()).not.toContain('generate.ts');
  });

  describe('of a version', () => {
    let dir: string;
    beforeEach(() => {
      dir = mkdtempSync(join(tmpdir(), 'test-data-'));
      mkdirSync(join(dir, 'bundle'));
    });
    afterEach(() => rmSync(dir, { recursive: true, force: true }));

    const create = () => {
      const command = /^ +run: '(.+)'$/m.exec(build[0] ?? '')?.[1] ?? 'exit 1';
      execFileSync('bash', ['-e', '-c', command], { cwd: dir });
    };
    const file = () => join(dir, 'bundle', 'test-data.sql');

    test('with a generator writes the data', () => {
      symlinkSync(resolve('.'), join(dir, 'app'));

      create();

      expect(readFileSync(file(), 'utf8')).toBe(testData(1));
    });

    test('from before there was one goes on without', () => {
      mkdirSync(join(dir, 'app'));

      create();

      expect(existsSync(file())).toBe(false);
    });
  });
});