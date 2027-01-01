import type { Texts } from '../../language/language';

export const userTexts = {
  signedInAs: { en: 'Signed in as', es: 'Sesión iniciada como' },
  logOut: { en: 'Log out', es: 'Cerrar sesión' },
  notSignedIn: { en: 'Not signed in', es: 'No has iniciado sesión' },
  signInAgain: {
    en: 'Reload the page to sign in.',
    es: 'Recarga la página para iniciar sesión.',
  },
} satisfies Texts;