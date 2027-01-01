import { Link } from 'react-router';
import { useTexts } from '../../language/LanguageProvider';
import { Section } from '../../ui/Section';
import { useBuildingBlocks } from './access';
import { buildingBlocksTexts } from './texts';

export function BuildingBlocksLink() {
  const t = useTexts(buildingBlocksTexts);
  if (useBuildingBlocks() !== 'yes') return null;
  return (
    <Section title={t.development}>
      <p>
        <Link to="/settings/building-blocks">{t.title}</Link>
      </p>
    </Section>
  );
}