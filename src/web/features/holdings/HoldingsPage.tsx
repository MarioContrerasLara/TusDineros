import { useTexts } from '../../language/LanguageProvider';
import { EmptyState } from '../../ui/EmptyState';
import { Page } from '../../ui/Page';
import { holdingsTexts } from './texts';

export function HoldingsPage() {
  const t = useTexts(holdingsTexts);
  return (
    <Page title={t.title}>
      <EmptyState icon="holdings" title={t.empty} text={t.emptyText} />
    </Page>
  );
}