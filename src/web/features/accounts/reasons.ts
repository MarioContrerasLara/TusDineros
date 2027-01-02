import { accountsTexts } from './texts';

// What the user reads for each reason of the server: see src/server/features/accounts/refused.ts.
// The others mean that something failed, or that the page was out of date.
const reasons: Record<string, keyof typeof accountsTexts> = {
  looks_the_same: 'looksTheSame',
  cash_looks_the_same: 'cashLooksTheSame',
  cash_not_available: 'cashNotAvailable',
  cash_in_use: 'cashInUse',
  institution_exists: 'bankExists',
};

export const textFor = (reason: string | undefined) => reasons[reason ?? ''] ?? 'notSaved';