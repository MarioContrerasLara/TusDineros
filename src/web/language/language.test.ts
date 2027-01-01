import { describe, expect, it } from 'vitest';
import { firstLanguage, languages, type Text, type Texts } from './language';

describe('the first language', () => {
  it.each([
    ['Spanish when the browser prefers it', null, ['es-ES', 'es', 'en'], 'es'],
    ['Spanish of any country', null, ['es-MX'], 'es'],
    ['English when the browser prefers it', null, ['en-GB', 'es'], 'en'],
    ['Spanish when it comes before English', null, ['ca-ES', 'es-ES', 'en'], 'es'],
    ['English when the browser prefers neither', null, ['fr-FR', 'de'], 'en'],
    ['English when the browser says nothing', null, [], 'en'],
    ['the saved one, whatever the browser prefers', 'en', ['es-ES'], 'en'],
    ['the preferred one when the saved one is unknown', 'xx', ['es-ES'], 'es'],
  ])('is %s', (_, saved, preferred, expected) => {
    expect(firstLanguage(saved, preferred)).toBe(expected);
  });
});

describe('the texts', () => {
  // Every texts.ts file, also those that later features add.
  const files = import.meta.glob<Record<string, unknown>>('../**/texts.ts', { eager: true });
  const isTexts = (value: unknown): value is Texts => typeof value === 'object' && value !== null;
  const all = Object.entries(files).flatMap(([file, exported]) =>
    Object.values(exported)
      .filter(isTexts)
      .flatMap((texts) => Object.entries(texts).map(([name, text]) => [file, name, text] as const)),
  );

  it('are found', () => {
    expect(Object.keys(files).length).toBeGreaterThanOrEqual(9);
    expect(all.length).toBeGreaterThan(50);
  });

  it.each(all)('%s has %s in both languages', (_, __, text: Text) => {
    expect(Object.keys(text).sort()).toEqual([...languages].sort());
    for (const language of languages) expect(text[language].trim()).not.toBe('');
  });

  it('cannot leave out a language, or the type check fails', () => {
    const incomplete = {
      // @ts-expect-error Spanish is missing. Without an error here, `npm run typecheck` fails.
      title: { en: 'Only in English' },
    } satisfies Texts;

    expect(incomplete).toBeDefined();
  });
});