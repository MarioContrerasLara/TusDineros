import type { Texts } from '../language/language';

// Texts that several features use. What only one feature says belongs in its own folder.
export const sharedTexts = {
  language: { en: 'Language', es: 'Idioma' },
  loading: { en: 'Loading…', es: 'Cargando…' },
  save: { en: 'Save', es: 'Guardar' },
  cancel: { en: 'Cancel', es: 'Cancelar' },
} satisfies Texts;