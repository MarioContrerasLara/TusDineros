import { NotFoundPage } from '../../app/NotFoundPage';
import { useTexts } from '../../language/LanguageProvider';
import { Loading } from '../../ui/Loading';
import { Page } from '../../ui/Page';
import { useBuildingBlocks } from './access';
import { ButtonExamples, ChoiceExample, FieldExamples } from './FormExamples';
import {
  EmptyExample,
  FactsExample,
  FormatExamples,
  ListExamples,
  MessageExamples,
  TableExample,
} from './ContentExamples';
import { buildingBlocksTexts } from './texts';

// Shows every shared component, to choose from and to check after a change to one of them.
export function BuildingBlocksPage() {
  const t = useTexts(buildingBlocksTexts);
  const available = useBuildingBlocks();

  if (available === 'no') return <NotFoundPage />;
  if (available === 'checking') {
    return (
      <Page title={t.title}>
        <Loading />
      </Page>
    );
  }
  return (
    <Page title={t.title}>
      <p className="text-soft">{t.intro}</p>
      <ButtonExamples />
      <ChoiceExample />
      <FieldExamples />
      <MessageExamples />
      <ListExamples />
      <TableExample />
      <FactsExample />
      <FormatExamples />
      <EmptyExample />
    </Page>
  );
}