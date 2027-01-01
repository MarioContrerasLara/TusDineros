import { useTexts } from '../../language/LanguageProvider';
import { EmptyState } from '../../ui/EmptyState';
import { Page } from '../../ui/Page';
import { overviewTexts } from './texts';

export function OverviewPage() {
  const t = useTexts(overviewTexts);
  return (
    <Page title={t.title}>
      <EmptyState icon="overview" title={t.empty} text={t.emptyText} />
    </Page>
  );
}