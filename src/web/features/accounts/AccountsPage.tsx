import { useTexts } from '../../language/LanguageProvider';
import { EmptyState } from '../../ui/EmptyState';
import { Page } from '../../ui/Page';
import { accountsTexts } from './texts';

export function AccountsPage() {
  const t = useTexts(accountsTexts);
  return (
    <Page title={t.title}>
      <EmptyState icon="accounts" title={t.empty} text={t.emptyText} />
    </Page>
  );
}