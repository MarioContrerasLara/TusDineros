import { useTexts } from '../../language/LanguageProvider';
import { Page } from '../../ui/Page';
import { AddIcon, EmptySection } from '../accounts/AddButton';
import { holdingsTexts } from './texts';

export function HoldingsPage() {
  const t = useTexts(holdingsTexts);
  return (
    <Page title={t.title} action={<AddIcon />}>
      <EmptySection title={t.empty} text={t.emptyText} />
    </Page>
  );
}