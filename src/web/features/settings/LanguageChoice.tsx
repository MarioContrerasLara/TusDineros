import { useLanguage, useTexts } from '../../language/LanguageProvider';
import { SelectRow } from '../../ui/List';
import { settingsTexts } from './texts';

// Each language is named in itself, so that anyone can find their own.
const options = [
  { value: 'en', label: 'English', lang: 'en' },
  { value: 'es', label: 'Español', lang: 'es' },
] as const;

export function LanguageChoice() {
  const t = useTexts(settingsTexts);
  const { language, setLanguage } = useLanguage();
  return (
    <SelectRow
      icon="language"
      title={t.language}
      options={options}
      value={language}
      onChange={setLanguage}
    />
  );
}