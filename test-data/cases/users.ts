import type { Case } from '../case.ts';
import { idOf, randomFor } from '../random.ts';

// The longest parts an address may have: 64 characters before the @, and 63 between two dots.
const longDomain = `${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(49)}.example.com`;
const longLogin = `${'long-login-'.padEnd(64, 'a')}@${longDomain}`;

export function users(seed: number): Case[] {
  const user = (name: string, login: string, joined: string): Case => ({
    name,
    rows: [
      {
        table: 'users',
        values: { id: idOf(seed, name), login, base_currency: 'EUR', created_at: joined },
      },
    ],
  });

  return [
    // You. When the data is loaded, scripts/test-data.mjs changes this address to yours.
    user('main', 'main@example.com', '2024-01-15 09:00:00'),
    // Has just joined. Later features give this user nothing.
    user('empty', 'empty@example.com', '2026-12-31 18:00:00'),
    user('long-login', longLogin, '2024-06-01 12:00:00'),
    user('special-characters', "special-characters.it's+test@example.com", '2024-06-02 12:00:00'),
    user('long-ago', 'long-ago@example.com', '2015-03-14 08:30:00'),
    ...[1, 2, 3, 4, 5].map((number) => {
      const name = `random-${number}`;
      const joined = randomFor(seed, name).moment('2020-01-01', '2026-12-01');
      return user(name, `${name}@example.com`, joined);
    }),
  ];
}