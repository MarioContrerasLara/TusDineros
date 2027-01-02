import { useTexts } from '../../language/LanguageProvider';
import { Page } from '../../ui/Page';
import { AddIcon, EmptySection } from '../accounts/AddButton';
import { transactionsTexts } from './texts';

export function TransactionsPage() {
  const t = useTexts(transactionsTexts);
  return (
    <Page title={t.title} action={<AddIcon />}>
      <EmptySection title={t.empty} text={t.emptyText} />
    </Page>
  );
}