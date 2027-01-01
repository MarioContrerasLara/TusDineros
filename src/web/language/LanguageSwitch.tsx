import { Choice } from '../ui/Choice';
import { sharedTexts } from '../ui/texts';
import { useLanguage, useTexts } from './LanguageProvider';

// Each language is named in itself, so that anyone can find their own.
const options = [
  { value: 'en', label: 'English', short: 'EN', lang: 'en' },
  { value: 'es', label: 'Español', short: 'ES', lang: 'es' },
] as const;

export function LanguageSwitch({ short = false }: { short?: boolean }) {
  const t = useTexts(sharedTexts);
  const { language, setLanguage } = useLanguage();
  return (
    <Choice
      label={t.language}
      options={options}
      value={language}
      onChange={setLanguage}
      short={short}
    />
  );
}