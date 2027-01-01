export const languages = ['en', 'es'] as const;
export type Language = (typeof languages)[number];

// A text, in every language of the app. A missing one fails `npm run typecheck`.
export type Text = Record<Language, string>;
// What a texts.ts file exports.
export type Texts = Record<string, Text>;

const isLanguage = (value: unknown): value is Language => languages.includes(value as Language);

// `preferred` is the browser's list, favourite first, such as ['es-ES', 'en'].
export function firstLanguage(saved: string | null, preferred: readonly string[]): Language {
  if (isLanguage(saved)) return saved;
  const codes = preferred.map((tag) => tag.toLowerCase().split('-')[0]);
  return codes.find(isLanguage) ?? 'en';
}