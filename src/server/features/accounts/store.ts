import { looksLike, type AccountType } from '../../../domain/accounts';
import { nameOfListed } from '../../../domain/institutions';
import { decrypt, encrypt } from '../../encryption';
import { Refused } from './refused';

export type Account = {
  id: string;
  type: AccountType;
  name: string | null;
  lastFour: string | null;
  cashAccountId: string | null;
  closedAt: string | null;
};
export type Institution = {
  id: string;
  // Its ID in the list of well-known ones, or null for one that the user added.
  listed: string | null;
  name: string;
  accounts: Account[];
};

// What a request asks for, once checked: see input.ts.
export type Where = { id: string } | { name: string; listed: string | null };
export type NewAccount = {
  where: Where;
  type: AccountType;
  name: string | null;
  lastFour: string | null;
  // For investments: an account that exists, or null to create one.
  cashAccountId: string | null;
};
export type Changes = { name?: string | null; lastFour?: string | null; institution?: string };

type StoredInstitution = { id: string; listed: string | null; name: string | null };
type StoredAccount = Account & { institutionId: string };

// Everything here belongs to one user. Every query names that user, so an account of somebody else
// is never found.
export function accountsOf(database: D1Database, key: CryptoKey, userId: string) {
  const write =
    (place: 'accounts.name' | 'accounts.last_four' | 'institutions.name') =>
    async (id: string, text: string | null) =>
      text === null ? null : encrypt(key, `${place}:${id}`, text);
  const nameFor = write('accounts.name');
  const lastFourFor = write('accounts.last_four');
  const institutionNameFor = write('institutions.name');

  // In the order they were added. The screens sort them for their language.
  async function list(): Promise<Institution[]> {
    const institutions = await database
      .prepare('SELECT id, listed, name FROM institutions WHERE user_id = ? ORDER BY rowid')
      .bind(userId)
      .all<StoredInstitution>();
    const accounts = await database
      .prepare(
        `SELECT id, institution_id AS institutionId, type, name, last_four AS lastFour,
           cash_account_id AS cashAccountId, closed_at AS closedAt
         FROM accounts WHERE user_id = ? ORDER BY rowid`,
      )
      .bind(userId)
      .all<StoredAccount>();

    const readable = await Promise.all(
      accounts.results.map(async ({ institutionId, ...account }) => ({
        institutionId,
        account: {
          ...account,
          name: account.name && (await decrypt(key, `accounts.name:${account.id}`, account.name)),
          lastFour:
            account.lastFour &&
            (await decrypt(key, `accounts.last_four:${account.id}`, account.lastFour)),
          // The database writes the moment in UTC, without saying so.
          closedAt: account.closedAt && `${account.closedAt.replace(' ', 'T')}Z`,
        },
      })),
    );
    return Promise.all(
      institutions.results.map(async ({ id, listed, name }) => ({
        id,
        listed,
        name: listed
          ? (nameOfListed(listed) ?? listed)
          : await decrypt(key, `institutions.name:${id}`, name ?? ''),
        accounts: readable
          .filter(({ institutionId }) => institutionId === id)
          .map(({ account }) => account),
      })),
    );
  }

  async function find(id: string) {
    const institutions = await list();
    for (const institution of institutions) {
      const account = institution.accounts.find((one) => one.id === id);
      if (account) return { institutions, institution, account };
    }
    throw new Refused(404, 'not_found');
  }

  async function insertAccount(institutionId: string, id: string, account: Omit<Account, 'id'>) {
    return database
      .prepare(
        `INSERT INTO accounts (id, user_id, institution_id, type, name, last_four, cash_account_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        ...[id, userId, institutionId, account.type],
        ...[await nameFor(id, account.name), await lastFourFor(id, account.lastFour)],
        account.cashAccountId,
      );
  }

  async function add({ where, type, name, lastFour, cashAccountId }: NewAccount) {
    const institutions = await list();
    const existing = institutions.find((one) =>
      'id' in where ? one.id === where.id : sameName(one.name, where.name),
    );
    if ('id' in where && !existing) throw new Refused(404, 'not_found');

    const statements: D1PreparedStatement[] = [];
    const institutionId = existing?.id ?? crypto.randomUUID();
    if (!existing && 'name' in where) {
      const own = where.listed ? null : await institutionNameFor(institutionId, where.name);
      statements.push(
        database
          .prepare('INSERT INTO institutions (id, user_id, listed, name) VALUES (?, ?, ?, ?)')
          .bind(institutionId, userId, where.listed, own),
      );
    }

    const open = (existing?.accounts ?? []).filter(({ closedAt }) => !closedAt);
    const account = { type, name, lastFour, closedAt: null };
    if (open.some((one) => looksLike(one, account))) throw new Refused(409, 'looks_the_same');

    let cash: string | null = null;
    if (type === 'investments' && cashAccountId) {
      const chosen = open.find((one) => one.id === cashAccountId && one.type === 'cash');
      if (!chosen) throw new Refused(409, 'cash_not_available');
      cash = chosen.id;
    } else if (type === 'investments') {
      const created = { type: 'cash', name: null, lastFour: null } as const;
      if (open.some((one) => looksLike(one, created))) {
        throw new Refused(409, 'cash_looks_the_same');
      }
      cash = crypto.randomUUID();
      statements.push(
        await insertAccount(institutionId, cash, {
          ...created,
          cashAccountId: null,
          closedAt: null,
        }),
      );
    }

    const id = crypto.randomUUID();
    statements.push(await insertAccount(institutionId, id, { ...account, cashAccountId: cash }));
    await database.batch(statements);
    return id;
  }

  async function change(id: string, changes: Changes) {
    const { institutions, institution, account } = await find(id);
    const name = changes.name === undefined ? account.name : changes.name;
    const lastFour = changes.lastFour === undefined ? account.lastFour : changes.lastFour;
    if (!account.closedAt) refuseLookAlikes(institution, { ...account, name, lastFour });

    const statements = [
      database
        .prepare('UPDATE accounts SET name = ?, last_four = ? WHERE id = ? AND user_id = ?')
        .bind(await nameFor(id, name), await lastFourFor(id, lastFour), id, userId),
    ];
    const renamed = changes.institution;
    if (renamed !== undefined && renamed !== institution.name) {
      if (institution.listed) throw new Refused(400, 'invalid');
      const others = institutions.filter((one) => one.id !== institution.id);
      if (others.some((one) => sameName(one.name, renamed))) {
        throw new Refused(409, 'institution_exists');
      }
      statements.push(
        database
          .prepare('UPDATE institutions SET name = ? WHERE id = ? AND user_id = ?')
          .bind(await institutionNameFor(institution.id, renamed), institution.id, userId),
      );
    }
    await database.batch(statements);
  }

  async function close(id: string) {
    const { institution, account } = await find(id);
    if (account.closedAt) return;
    if (institution.accounts.some((one) => one.cashAccountId === id && !one.closedAt)) {
      throw new Refused(409, 'cash_in_use');
    }
    await database
      .prepare('UPDATE accounts SET closed_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?')
      .bind(id, userId)
      .run();
  }

  // An investment account cannot be open without its cash, so that one comes back too.
  async function reopen(id: string) {
    const { institution, account } = await find(id);
    const closed = institution.accounts.filter(
      (one) => one.closedAt && (one.id === id || one.id === account.cashAccountId),
    );
    for (const one of closed) refuseLookAlikes(institution, one);
    await database.batch(
      closed.map((one) =>
        database
          .prepare('UPDATE accounts SET closed_at = NULL WHERE id = ? AND user_id = ?')
          .bind(one.id, userId),
      ),
    );
  }

  // The bank goes together with its last account.
  async function remove(id: string) {
    const { institution } = await find(id);
    if (institution.accounts.some((one) => one.cashAccountId === id)) {
      throw new Refused(409, 'cash_in_use');
    }
    await database.batch([
      database.prepare('DELETE FROM accounts WHERE id = ? AND user_id = ?').bind(id, userId),
      database
        .prepare(
          `DELETE FROM institutions WHERE id = ? AND user_id = ?
             AND NOT EXISTS (SELECT 1 FROM accounts WHERE institution_id = institutions.id)`,
        )
        .bind(institution.id, userId),
    ]);
  }

  return { list, add, change, close, reopen, remove };
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function refuseLookAlikes(institution: Institution, account: Account) {
  const others = institution.accounts.filter((one) => one.id !== account.id && !one.closedAt);
  if (others.some((one) => looksLike(one, account))) throw new Refused(409, 'looks_the_same');
}