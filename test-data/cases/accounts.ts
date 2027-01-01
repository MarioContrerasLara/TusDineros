import type { Case, Row } from '../case.ts';
import { idOf, randomFor } from '../random.ts';
import { listedInstitutions } from '../../src/domain/institutions.ts';

type Bank = { listed: string } | { name: string };
type Account = {
  type: 'investments' | 'cash' | 'savings';
  name?: string;
  lastFour?: string;
  // The place in the list of the cash account it pays from. That one comes first.
  paysFrom?: number;
  closed?: string;
};

const text = (value: string | undefined) => (value === undefined ? null : { encrypt: value });

// One bank of a user, with its accounts.
function bank(seed: number, user: string, name: string, where: Bank, accounts: Account[]): Case {
  const userId = idOf(seed, user);
  const institutionId = idOf(seed, name);
  const accountId = (index: number) => idOf(seed, `${name}-${index}`);
  const opened = '2024-02-01 10:00:00';
  const institution: Row = {
    table: 'institutions',
    values: {
      ...{ id: institutionId, user_id: userId },
      listed: 'listed' in where ? where.listed : null,
      name: 'name' in where ? text(where.name) : null,
      created_at: opened,
    },
  };
  return {
    name,
    rows: [
      institution,
      ...accounts.map(({ type, name: own, lastFour, paysFrom, closed }, index): Row => ({
        table: 'accounts',
        values: {
          ...{ id: accountId(index), user_id: userId, institution_id: institutionId, type },
          ...{ name: text(own), last_four: text(lastFour) },
          cash_account_id: paysFrom === undefined ? null : accountId(paysFrom),
          ...{ closed_at: closed ?? null, created_at: opened },
        },
      })),
    ],
  };
}

function randomBanks(seed: number, user: string): Case[] {
  const random = randomFor(seed, `${user}-banks`);
  const first = random.whole(0, listedInstitutions.length - 1);
  return Array.from({ length: random.whole(1, 3) }, (_, index) => {
    // Seven places further each time, so that no user has the same bank twice.
    const { id } = listedInstitutions[(first + index * 7) % listedInstitutions.length]!;
    const lastFour = () =>
      random.whole(0, 1) ? String(random.whole(0, 9999)).padStart(4, '0') : undefined;
    const accounts: Account[] = random.whole(0, 2)
      ? [
          { type: 'cash', lastFour: lastFour() },
          { type: 'investments', lastFour: lastFour(), paysFrom: 0 },
        ]
      : [{ type: 'savings', lastFour: lastFour() }];
    return bank(seed, user, `${user}-bank-${index + 1}`, { listed: id }, accounts);
  });
}

export function accounts(seed: number): Case[] {
  const mine = (name: string, where: Bank, list: Account[]) =>
    bank(seed, 'main', name, where, list);
  return [
    mine('broker', { listed: 'trade-republic' }, [
      { type: 'cash', lastFour: '4822' },
      { type: 'investments', lastFour: '4821', paysFrom: 0 },
    ]),
    mine('shared-cash', { listed: 'myinvestor' }, [
      { type: 'cash', lastFour: '0093' },
      { type: 'investments', paysFrom: 0 },
      { type: 'investments', name: 'Fondos', lastFour: '1088', paysFrom: 0 },
    ]),
    mine('own-bank', { name: 'Village bank' }, [
      { type: 'savings', name: 'Holidays', lastFour: '7315' },
    ]),
    mine('long-names', { name: 'My bank with the longest name that the app allows, 60 in all' }, [
      { type: 'cash', name: 'An account with a name as long as the app allows, 60 letters' },
      { type: 'savings', name: 'Oneverylongwordwithoutanyspaceswheretheappcouldbreakthelines' },
    ]),
    mine('special-names', { name: `Caja "El Ñandú" d'Alcoi & <b>Söhne</b>` }, [
      { type: 'cash', name: `it's "mine"; DROP TABLE accounts; --` },
      { type: 'savings', name: 'Jubilación 🏖️ 2040' },
    ]),
    mine('closed', { listed: 'openbank' }, [
      { type: 'cash', closed: '2026-11-03 10:00:00' },
      { type: 'savings', lastFour: '5500' },
    ]),
    ...[1, 2, 3, 4, 5].flatMap((number) => randomBanks(seed, `random-${number}`)),
  ];
}