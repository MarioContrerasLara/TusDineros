export type User = { id: string; login: string; baseCurrency: string };

// The record of a login, created the first time it is seen.
export async function findOrCreateUser(database: D1Database, login: string): Promise<User> {
  const find = () =>
    database
      .prepare('SELECT id, login, base_currency AS baseCurrency FROM users WHERE login = ?')
      .bind(login)
      .first<User>();

  const known = await find();
  if (known) return known;

  // Of two first requests at the same moment, the second insert does nothing.
  await database
    .prepare('INSERT INTO users (id, login) VALUES (?, ?) ON CONFLICT (login) DO NOTHING')
    .bind(crypto.randomUUID(), login)
    .run();
  const created = await find();
  if (!created) throw new Error('the user record was not created');
  return created;
}