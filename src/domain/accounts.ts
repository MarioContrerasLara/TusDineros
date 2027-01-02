// In the order they are shown.
export const accountTypes = ['investments', 'cash', 'savings'] as const;
export type AccountType = (typeof accountTypes)[number];

export const isAccountType = (value: unknown): value is AccountType =>
  accountTypes.includes(value as AccountType);

// The longest name of an account or a bank.
export const longestName = 60;

// The end of an account number, however it was typed: "ES00 0000 4821" gives "4821". The full number
// is never saved, and must not leave the browser.
export const lastFourOf = (number: string) => number.replace(/[^\p{L}\p{N}]/gu, '').slice(-4);

export const isLastFour = (text: string) => /^[\p{L}\p{N}]{4}$/u.test(text);

type Appearance = { type: AccountType; name: string | null; lastFour: string | null };

// Two open accounts at one bank must differ in something that the user sees.
export function looksLike(a: Appearance, b: Appearance) {
  const same = (one: string | null, other: string | null) =>
    (one ?? '').toLowerCase() === (other ?? '').toLowerCase();
  return a.type === b.type && same(a.name, b.name) && same(a.lastFour, b.lastFour);
}