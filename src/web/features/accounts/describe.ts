import { accountTypes } from '../../../domain/accounts';
import { useLanguage, useTexts } from '../../language/LanguageProvider';
import type { Account, Institution } from './api';
import { accountsTexts } from './texts';

// How accounts are called, described and sorted, in the current language.
export function useDescribe() {
  const t = useTexts(accountsTexts);
  const { language } = useLanguage();

  const nameOf = (account: Account) => account.name ?? t[account.type];

  // What tells it apart from the others: "Ending in 4821", or "Investments, ending in 1088".
  function detailsOf({ name, type, lastFour }: Account) {
    if (!name) return lastFour ? `${t.endingIn} ${lastFour}` : undefined;
    return lastFour ? `${t[type]}, ${t.endingIn.toLowerCase()} ${lastFour}` : t[type];
  }

  // In one line, for a list of choices.
  const inOneLine = (account: Account) =>
    nameOf(account) + (account.lastFour ? `, ${t.endingIn.toLowerCase()} ${account.lastFour}` : '');

  const { compare } = new Intl.Collator(language, { numeric: true });
  const sorted = (accounts: readonly Account[]) =>
    accounts.toSorted(
      (a, b) =>
        accountTypes.indexOf(a.type) - accountTypes.indexOf(b.type) ||
        // The ones called by their type come first.
        Number(Boolean(a.name)) - Number(Boolean(b.name)) ||
        compare(inOneLine(a), inOneLine(b)),
    );
  const sortedInstitutions = (institutions: readonly Institution[]) =>
    institutions.toSorted((a, b) => compare(a.name, b.name));

  return { nameOf, detailsOf, inOneLine, sorted, sortedInstitutions };
}