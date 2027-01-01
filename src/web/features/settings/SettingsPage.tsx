import { LanguageSwitch } from '../../language/LanguageSwitch';
import { useTexts } from '../../language/LanguageProvider';
import { Page } from '../../ui/Page';
import { Section } from '../../ui/Section';
import { sharedTexts } from '../../ui/texts';
import { BuildingBlocksLink } from '../building-blocks/BuildingBlocksLink';
import { HealthStatus } from '../health/HealthStatus';
import { CurrentUser } from '../user/CurrentUser';
import { AppearanceChoice } from './AppearanceChoice';
import { settingsTexts } from './texts';

export function SettingsPage() {
  const t = useTexts(settingsTexts);
  const shared = useTexts(sharedTexts);
  return (
    <Page title={t.title}>
      <Section title={shared.language}>
        <LanguageSwitch />
      </Section>
      <Section title={t.appearance}>
        <AppearanceChoice />
      </Section>
      <HealthStatus />
      <CurrentUser />
      <BuildingBlocksLink />
    </Page>
  );
}