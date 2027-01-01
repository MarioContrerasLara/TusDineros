import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../../env';
import app from '../../index';
import { testDatabase } from '../../test-database';
import type { Account, Institution } from './store';

let database: ReturnType<typeof testDatabase>;
let env: Env;
beforeEach(() => {
  database = testDatabase();
  env = {
    ...{ DB: database.d1, APP_ENV: 'local', APP_VERSION: 'v1.2.3', APP_COMMIT: 'abc1234' },
    ...{ ACCESS_TEAM_DOMAIN: '', ACCESS_AUD: '' },
  };
});

type Who = 'a' | 'b';
const ownPage = { 'Sec-Fetch-Site': 'same-origin' };
const ask = (method: string, path: string, body?: unknown, who: Who = 'a', headers = ownPage) =>
  app.request(
    `/api/accounts${path}`,
    {
      method,
      headers: { ...headers, 'X-Pretend-User': who },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    env,
  );

// What a request did: its status, and the reason when it was refused.
async function outcome(request: Response | Promise<Response>) {
  const response = await request;
  const text = await response.text();
  const reason = text ? (JSON.parse(text) as { error?: string }).error : undefined;
  return reason ? `${response.status} ${reason}` : String(response.status);
}

const list = async (who: Who = 'a') =>
  ((await (await ask('GET', '', undefined, who)).json()) as { institutions: Institution[] })
    .institutions;
async function add(body: object, who: Who = 'a') {
  const response = await ask('POST', '', body, who);
  expect(response.status).toBe(201);
  return ((await response.json()) as { id: string }).id;
}
const everyAccount = async (who: Who = 'a') => (await list(who)).flatMap((one) => one.accounts);
const account = async (id: string) =>
  (await everyAccount()).find((one) => one.id === id) as Account;

const brokerA = { name: 'Broker A' };
const investments = { institution: brokerA, type: 'investments' };

describe('adding', () => {
  it('an investment account also creates its cash account', async () => {
    const id = await add({ ...investments, name: ' Funds ', lastFour: '4821' });

    const [institution, ...others] = await list();
    expect(others).toEqual([]);
    expect(institution).toMatchObject({ listed: null, name: 'Broker A' });
    const [cash, funds] = institution!.accounts;
    expect(institution!.accounts).toHaveLength(2);
    expect(cash).toMatchObject({ type: 'cash', name: null, lastFour: null, cashAccountId: null });
    expect(funds).toEqual({
      ...{ id, type: 'investments', name: 'Funds', lastFour: '4821' },
      ...{ cashAccountId: cash!.id, closedAt: null },
    });
  });

  it('a second investment account can share the cash', async () => {
    const first = await account(await add(investments));
    const [{ id: institution }] = (await list()) as [Institution];

    await add({
      ...{ institution: { id: institution }, type: 'investments', name: 'Funds' },
      cashAccountId: first.cashAccountId,
    });

    const all = await everyAccount();
    expect(all.map(({ type }) => type).sort()).toEqual(['cash', 'investments', 'investments']);
    const paysFrom = all.filter(({ type }) => type !== 'cash').map((one) => one.cashAccountId);
    expect(new Set(paysFrom)).toEqual(new Set([first.cashAccountId]));
  });

  it('savings is one account', async () => {
    await add({ institution: { name: 'Bank C' }, type: 'savings' });

    expect(await everyAccount()).toMatchObject([{ type: 'savings', cashAccountId: null }]);
  });

  it('a bank is kept once, however it is chosen', async () => {
    await add({ institution: { listed: 'openbank' }, type: 'savings' });
    await add({ institution: { listed: 'openbank' }, type: 'cash' });
    await add({ institution: { name: ' OPENBANK ' }, type: 'cash', name: 'Other' });
    await add({ institution: { name: 'Village bank' }, type: 'cash' });
    await add({ institution: { name: 'village BANK' }, type: 'savings' });

    const institutions = await list();
    expect(
      institutions.map(({ listed, name, accounts }) => [listed, name, accounts.length]),
    ).toEqual([
      ['openbank', 'Openbank', 3],
      [null, 'Village bank', 2],
    ]);
  });

  it('two accounts at one bank must differ in what the user sees', async () => {
    const cash = { institution: brokerA, type: 'cash' };
    await add(cash);

    expect(await outcome(ask('POST', '', cash))).toBe('409 looks_the_same');
    await add({ ...cash, lastFour: '4822' });
    await add({ ...cash, name: 'Holidays' });
    expect(await outcome(ask('POST', '', { ...cash, name: 'HOLIDAYS' }))).toBe(
      '409 looks_the_same',
    );
    await add({ institution: { name: 'Bank C' }, type: 'cash' });
    // It would create a second cash account without a name.
    expect(await outcome(ask('POST', '', investments))).toBe('409 cash_looks_the_same');
    expect(await everyAccount()).toHaveLength(4);
  });

  it('investments only pay from an open cash account at the same bank', async () => {
    const savings = await add({ institution: brokerA, type: 'savings' });
    const elsewhere = await add({ institution: { name: 'Bank C' }, type: 'cash' });
    const closed = await add({ institution: brokerA, type: 'cash' });
    await ask('POST', `/${closed}/close`);

    for (const cashAccountId of [savings, elsewhere, closed, 'missing']) {
      expect(await outcome(ask('POST', '', { ...investments, cashAccountId }))).toBe(
        '409 cash_not_available',
      );
    }
    expect(await everyAccount()).toHaveLength(3);
  });

  it.each([
    ['no body', undefined],
    ['a list', []],
    ['no bank', { type: 'cash' }],
    ['a bank without a name', { type: 'cash', institution: { name: '  ' } }],
    ['a bank that is not in the list', { type: 'cash', institution: { listed: 'unknown' } }],
    ['an unknown type', { type: 'deposit', institution: brokerA }],
    ['a name of 61 characters', { type: 'cash', institution: brokerA, name: 'x'.repeat(61) }],
    ['a bank name of 61 characters', { type: 'cash', institution: { name: 'x'.repeat(61) } }],
    ['a name that is not a text', { type: 'cash', institution: brokerA, name: 5 }],
    ['a full number', { type: 'cash', institution: brokerA, lastFour: 'ES0000004821' }],
    ['too short a number', { type: 'cash', institution: brokerA, lastFour: '21' }],
  ])('refuses %s', async (_, body) => {
    expect(await outcome(ask('POST', '', body))).toBe('400 invalid');
    expect(await list()).toEqual([]);
  });
});

describe('changing', () => {
  it('the name and the number, and back to none', async () => {
    const id = await add({ institution: brokerA, type: 'cash', lastFour: '4822' });

    expect(await outcome(ask('PATCH', `/${id}`, { name: 'Holidays' }))).toBe('204');
    expect(await account(id)).toMatchObject({ name: 'Holidays', lastFour: '4822' });
    await ask('PATCH', `/${id}`, { name: '', lastFour: null });
    expect(await account(id)).toMatchObject({ name: null, lastFour: null });
  });

  it('refuses to make two accounts look the same', async () => {
    await add({ institution: brokerA, type: 'cash', name: 'Holidays' });
    const id = await add({ institution: brokerA, type: 'cash' });

    expect(await outcome(ask('PATCH', `/${id}`, { name: 'holidays' }))).toBe('409 looks_the_same');
    expect(await account(id)).toMatchObject({ name: null });
  });

  it('the name of a bank that the user added, but not of one in the list', async () => {
    const own = await add({ institution: brokerA, type: 'cash' });
    const listed = await add({ institution: { listed: 'openbank' }, type: 'cash' });
    const rename = (id: string, institution: string) =>
      outcome(ask('PATCH', `/${id}`, { institution }));

    expect(await rename(own, 'Broker Z')).toBe('204');
    expect(await rename(own, 'openbank')).toBe('409 institution_exists');
    expect(await rename(own, ' ')).toBe('400 invalid');
    expect(await rename(listed, 'Broker Y')).toBe('400 invalid');
    // The form always sends it. The same name is no change.
    expect(await rename(listed, 'Openbank')).toBe('204');
    expect((await list()).map(({ name }) => name)).toEqual(['Broker Z', 'Openbank']);
  });
});

describe('closing and reopening', () => {
  it('the cash account of an open investment account stays open', async () => {
    const id = await add(investments);
    const cash = (await account(id)).cashAccountId!;

    expect(await outcome(ask('POST', `/${cash}/close`))).toBe('409 cash_in_use');
    expect(await outcome(ask('POST', `/${id}/close`))).toBe('204');
    expect(await outcome(ask('POST', `/${cash}/close`))).toBe('204');
    const closed = await everyAccount();
    for (const { closedAt } of closed) expect(Date.parse(closedAt!)).toBeGreaterThan(0);

    // Closing again keeps the first date.
    database.sqlite.exec("UPDATE accounts SET closed_at = '2026-11-03 10:00:00'");
    expect(await outcome(ask('POST', `/${id}/close`))).toBe('204');
    expect((await account(id)).closedAt).toBe('2026-11-03T10:00:00Z');
  });

  it('reopening investments also reopens the cash', async () => {
    const id = await add(investments);
    const cash = (await account(id)).cashAccountId!;
    await ask('POST', `/${id}/close`);
    await ask('POST', `/${cash}/close`);

    expect(await outcome(ask('POST', `/${id}/reopen`))).toBe('204');
    expect((await everyAccount()).map(({ closedAt }) => closedAt)).toEqual([null, null]);
    expect(await outcome(ask('POST', `/${id}/reopen`))).toBe('204');
  });

  it('a closed account does not count as one that looks the same, until it is reopened', async () => {
    const cash = { institution: brokerA, type: 'cash' };
    const first = await add(cash);
    await ask('POST', `/${first}/close`);
    await add(cash);

    expect(await outcome(ask('POST', `/${first}/reopen`))).toBe('409 looks_the_same');
    expect(await outcome(ask('PATCH', `/${first}`, { name: 'Old' }))).toBe('204');
    expect(await outcome(ask('POST', `/${first}/reopen`))).toBe('204');
  });
});

describe('deleting', () => {
  it('the bank goes with its last account', async () => {
    const id = await add(investments);
    const cash = (await account(id)).cashAccountId!;

    expect(await outcome(ask('DELETE', `/${cash}`))).toBe('409 cash_in_use');
    expect(await outcome(ask('DELETE', `/${id}`))).toBe('204');
    expect(await list()).toHaveLength(1);
    expect(await outcome(ask('DELETE', `/${cash}`))).toBe('204');
    expect(await list()).toEqual([]);
    expect(database.sqlite.prepare('SELECT count(*) AS n FROM institutions').get()?.n).toBe(0);
  });

  it('the cash of a closed investment account stays too', async () => {
    const id = await add(investments);
    const cash = (await account(id)).cashAccountId!;
    await ask('POST', `/${id}/close`);

    expect(await outcome(ask('DELETE', `/${cash}`))).toBe('409 cash_in_use');
  });
});

describe('privacy', () => {
  it('another user cannot see, change, close or delete an account', async () => {
    const id = await add({ ...investments, name: 'Funds' });
    const before = await list();
    const institution = { id: before[0]!.id };
    const cashAccountId = before[0]!.accounts[0]!.id;

    expect(await list('b')).toEqual([]);
    for (const [method, path, body] of [
      ['PATCH', `/${id}`, { name: 'Stolen' }],
      ['POST', `/${id}/close`],
      ['POST', `/${id}/reopen`],
      ['DELETE', `/${id}`],
      ['POST', '', { institution, type: 'cash' }],
    ] as const) {
      expect(await outcome(ask(method, path, body, 'b')), `${method} ${path}`).toBe(
        '404 not_found',
      );
    }
    // The same answers as for an account that does not exist.
    expect(await outcome(ask('DELETE', '/missing', undefined, 'b'))).toBe('404 not_found');
    expect(await outcome(ask('POST', '', { ...investments, cashAccountId }, 'b'))).toBe(
      '409 cash_not_available',
    );
    expect(await list()).toEqual(before);
    expect(await list('b')).toEqual([]);
  });

  it('the database refuses an account at the bank of another user, or with cash elsewhere', async () => {
    await add(investments);
    await add({ institution: brokerA, type: 'cash' }, 'b');
    const [a, b] = [(await list())[0]!, (await list('b'))[0]!];
    const userB = String(
      database.sqlite.prepare("SELECT id FROM users WHERE login LIKE 'pretend-b%'").get()?.id,
    );
    const insert = (institution: string, cash: string) => () =>
      database.sqlite
        .prepare(
          `INSERT INTO accounts (id, user_id, institution_id, type, cash_account_id)
           VALUES ('x', ?, ?, 'investments', ?)`,
        )
        .run(userB, institution, cash);

    expect(insert(a.id, a.accounts[0]!.id)).toThrow('FOREIGN KEY');
    expect(insert(b.id, a.accounts[0]!.id)).toThrow('FOREIGN KEY');
    expect(insert(b.id, b.accounts[0]!.id)).not.toThrow();
  });

  it('the database holds no readable name or number', async () => {
    await add({
      institution: { name: 'Village bank' },
      type: 'cash',
      name: 'Holidays',
      lastFour: '4821',
    });
    const id = await add({ institution: brokerA, type: 'cash' });
    await ask('PATCH', `/${id}`, { name: 'Wedding', lastFour: '7315', institution: 'Broker Z' });

    const tables = ['institutions', 'accounts'].map((table) =>
      database.sqlite.prepare(`SELECT * FROM ${table}`).all(),
    );

    const stored = JSON.stringify(tables).toLowerCase();
    for (const typed of ['village', 'holidays', '4821', 'broker', 'wedding', '7315']) {
      // An ID is random and could contain the four digits.
      expect(stored.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, '')).not.toContain(typed);
    }
  });

  it('the answer is not kept by the browser', async () => {
    expect((await ask('GET', '')).headers.get('Cache-Control')).toBe('no-store');
  });

  it.each([
    ['another website', { 'Sec-Fetch-Site': 'cross-site', Origin: 'https://evil.example.com' }],
    ['another address of the same site', { 'Sec-Fetch-Site': 'same-site' }],
    ['another website, in an old browser', { Origin: 'https://evil.example.com' }],
    ['nobody knows where', {}],
  ])('refuses a change sent from %s', async (_, headers) => {
    const id = await add(investments);

    for (const [method, path] of [
      ['POST', ''],
      ['PATCH', `/${id}`],
      ['POST', `/${id}/close`],
      ['DELETE', `/${id}`],
    ] as const) {
      const response = ask(method, path, investments, 'a', headers as typeof ownPage);
      expect(await outcome(response)).toBe('403 not_from_the_app');
    }
    expect(await everyAccount()).toHaveLength(2);
  });

  it('accepts a change from its own page in an old browser', async () => {
    const headers = { Origin: 'http://localhost' } as unknown as typeof ownPage;

    expect(await outcome(ask('POST', '', investments, 'a', headers))).toBe('201');
  });
});

describe('the encryption key', () => {
  it('without a good one, nothing is saved and the answer does not say why', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await add(investments);
    env = { ...env, APP_ENV: 'dev', DATA_KEY: 'wrong' };
    // In DEV the login needs a token, so this asks the accounts directly.
    const { accounts } = await import('./accounts');
    const { Hono } = await import('hono');
    const signedIn = new Hono<{ Bindings: Env; Variables: { user: object } }>();
    signedIn.use(async (c, next) => {
      c.set('user', { id: 'x', login: 'x', baseCurrency: 'EUR' });
      await next();
    });
    signedIn.route('/', accounts as never);

    const response = await signedIn.request(
      '/',
      { method: 'POST', body: JSON.stringify(investments) },
      env,
    );

    expect(response.status).toBe(500);
    expect(await response.text()).toBe('Internal Server Error');
  });
});