import type { Texts } from '../language/language';

// A name, so the same in both languages.
export const appName = 'TusDineros';

// Texts around the pages: the menu and the pages that no feature owns.
export const appTexts = {
  mainMenu: { en: 'Main menu', es: 'Menú principal' },
  environment: { en: 'Environment', es: 'Entorno' },
  unknownEnvironment: { en: 'Unknown environment', es: 'Entorno desconocido' },

  notFound: { en: 'Page not found', es: 'Página no encontrada' },
  notFoundText: { en: 'This address does not exist.', es: 'Esta dirección no existe.' },
  toOverview: { en: 'Go to Overview', es: 'Ir a Resumen' },

  crash: { en: 'Something went wrong', es: 'Algo ha fallado' },
  crashText: {
    en: 'This page cannot be shown. Reload it to try again.',
    es: 'No se puede mostrar esta página. Recárgala para volver a intentarlo.',
  },
} satisfies Texts;