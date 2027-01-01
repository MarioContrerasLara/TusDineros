import { useTexts } from '../../language/LanguageProvider';
import { LinkRow } from '../../ui/List';
import { useBuildingBlocks } from './access';
import { buildingBlocksTexts } from './texts';

// A row of Settings.
export function BuildingBlocksLink() {
  const t = useTexts(buildingBlocksTexts);
  if (useBuildingBlocks() !== 'yes') return null;
  return <LinkRow icon="blocks" title={t.title} text={t.about} to="/settings/building-blocks" />;
}