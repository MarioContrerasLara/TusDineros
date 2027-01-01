import { useTexts } from '../../language/LanguageProvider';
import { List } from '../../ui/List';
import { Page } from '../../ui/Page';
import { BuildingBlocksLink } from '../building-blocks/BuildingBlocksLink';
import { HealthStatus } from '../health/HealthStatus';
import { CurrentUser } from '../user/CurrentUser';
import { AppearanceChoice } from './AppearanceChoice';
import { LanguageChoice } from './LanguageChoice';
import { settingsTexts } from './texts';

export function SettingsPage() {
  const t = useTexts(settingsTexts);
  return (
    <Page title={t.title}>
      <div className="max-w-155">
        <List>
          <LanguageChoice />
          <AppearanceChoice />
          <CurrentUser />
          <BuildingBlocksLink />
        </List>
      </div>
      <HealthStatus />
    </Page>
  );
}