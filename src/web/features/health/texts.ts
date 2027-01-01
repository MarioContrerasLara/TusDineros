import type { Texts } from '../../language/language';

export const healthTexts = {
  about: { en: 'About', es: 'Acerca de' },
  version: { en: 'Version', es: 'Versión' },
  environment: { en: 'Environment', es: 'Entorno' },
  checking: { en: 'Checking the server…', es: 'Comprobando el servidor…' },
  works: { en: 'Server and database OK', es: 'Servidor y base de datos OK' },
  databaseFails: {
    en: 'Server OK, but the database does not answer',
    es: 'Servidor OK, pero la base de datos no responde',
  },
  serverFails: { en: 'The server does not answer', es: 'El servidor no responde' },
} satisfies Texts;