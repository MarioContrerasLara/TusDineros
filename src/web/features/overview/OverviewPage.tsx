import { useTexts } from '../../language/LanguageProvider';
import { Page } from '../../ui/Page';
import { AddIcon, EmptySection } from '../accounts/AddButton';
import { overviewTexts } from './texts';

export function OverviewPage() {
  const t = useTexts(overviewTexts);
  return (
    <Page title={t.title} action={<AddIcon />}>
      <EmptySection title={t.empty} text={t.emptyText} />
    </Page>
  );
}