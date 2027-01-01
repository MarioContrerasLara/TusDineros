import { useTexts } from '../../language/LanguageProvider';
import { EmptyState } from '../../ui/EmptyState';
import { Page } from '../../ui/Page';
import { transactionsTexts } from './texts';

export function TransactionsPage() {
  const t = useTexts(transactionsTexts);
  return (
    <Page title={t.title}>
      <EmptyState icon="transactions" title={t.empty} text={t.emptyText} />
    </Page>
  );
}