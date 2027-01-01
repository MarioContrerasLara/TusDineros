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
      all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
      run: async () => {
        const { changes } = sqlite.prepare(sql).run(...values);
        return { meta: { changes: Number(changes) } };
      },
    };
    return statement;
  };
  // All of them or none, as in D1.
  const batch = async (statements: ReturnType<typeof prepare>[]) => {
    sqlite.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      sqlite.exec('COMMIT');
      return results;
    } catch (failure) {
      sqlite.exec('ROLLBACK');
      throw failure;
    }
  };
  return { d1: { prepare, batch } as unknown as D1Database, sqlite };
}