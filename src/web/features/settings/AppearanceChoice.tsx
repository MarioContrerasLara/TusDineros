import { useState } from 'react';
import { useTexts } from '../../language/LanguageProvider';
import { SelectRow } from '../../ui/List';
import { changeAppearance, currentAppearance, type Appearance } from './appearance';
import { settingsTexts } from './texts';

export function AppearanceChoice() {
  const t = useTexts(settingsTexts);
  const [appearance, setAppearance] = useState(currentAppearance);

  function choose(chosen: Appearance) {
    changeAppearance(chosen);
    setAppearance(chosen);
  }

  return (
    <SelectRow
      icon="appearance"
      title={t.appearance}
      options={[
        { value: 'device', label: t.device },
        { value: 'light', label: t.light },
        { value: 'dark', label: t.dark },
      ]}
      value={appearance}
      onChange={choose}
    />
  );
}