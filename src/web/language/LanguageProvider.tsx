import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { recall, remember } from '../app/remember';
import { firstLanguage, type Language, type Texts } from './language';

type Current = { language: Language; setLanguage: (language: Language) => void };

const LanguageContext = createContext<Current | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(() =>
    firstLanguage(recall('language'), navigator.languages),
  );

  // Screen readers and the browser's own translation need to know the language of the page.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function choose(chosen: Language) {
    remember('language', chosen);
    setLanguage(chosen);
  }

  return <LanguageContext value={{ language, setLanguage: choose }}>{children}</LanguageContext>;
}

export function useLanguage(): Current {
  const current = useContext(LanguageContext);
  if (!current) throw new Error('useLanguage needs a LanguageProvider around it');
  return current;
}

// The texts of a feature in the current language: `const t = useTexts(holdingsTexts)`, then `t.title`.
export function useTexts<T extends Texts>(texts: T): Record<keyof T, string> {
  const { language } = useLanguage();
  const chosen = Object.entries(texts).map(([name, text]) => [name, text[language]]);
  return Object.fromEntries(chosen) as Record<keyof T, string>;
}