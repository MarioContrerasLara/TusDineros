import { Link } from 'react-router';
import { useTexts } from '../../language/LanguageProvider';
import { ButtonLink } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { Icon } from '../../ui/Icon';
import { useNoAccounts } from './AccountsProvider';
import { accountsTexts } from './texts';

const form = '/accounts/new';

// At the top of a computer.
export function AddButton() {
  const t = useTexts(accountsTexts);
  return <ButtonLink to={form}>{t.add}</ButtonLink>;
}

// The same on a phone, next to the title of each section. While there are no accounts, the page has
// a large button instead.
export function AddIcon() {
  const t = useTexts(accountsTexts);
  if (useNoAccounts()) return null;
  return (
    <Link to={form} aria-label={t.add} className="-mr-2.5 grid size-11 place-items-center">
      <Icon name="add" className="size-6" />
    </Link>
  );
}

// A section that has nothing to show yet. Without accounts, adding the first one is the way to start.
export function EmptySection({ title, text }: { title: string; text: string }) {
  const t = useTexts(accountsTexts);
  const noAccounts = useNoAccounts();
  return (
    <EmptyState title={title} text={text}>
      {noAccounts && <ButtonLink to={form}>{t.addAccount}</ButtonLink>}
    </EmptyState>
  );
}