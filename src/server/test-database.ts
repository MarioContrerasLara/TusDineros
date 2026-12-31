// For tests only: the real migrations on an in-memory SQLite, behind the part of D1 the app uses.
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

export function testDatabase() {
  const sqlite = new DatabaseSync(':memory:');
  for (const file of readdirSync('migrations')
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    sqlite.exec(readFileSync(`migrations/${file}`, 'utf8'));
  }
  const prepare = (sql: string) => {
    let values: SQLInputValue[] = [];
    const statement = {
      bind(...given: SQLInputValue[]) {
        values = given;
        return statement;
      },
      first: async () => sqlite.prepare(sql).get(...values) ?? null,
      run: async () => void sqlite.prepare(sql).run(...values),
    };
    return statement;
  };
  return { d1: { prepare } as unknown as D1Database, sqlite };
}