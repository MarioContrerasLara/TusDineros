import type { Texts } from '../../language/language';

export const accountsTexts = {
  title: { en: 'Accounts', es: 'Cuentas' },
  empty: { en: 'No accounts yet', es: 'Todavía no hay cuentas' },
  emptyText: {
    en: 'Add the broker or bank where you keep your money.',
    es: 'Añade el bróker o el banco donde tienes tu dinero.',
  },
  notLoaded: {
    en: 'Your accounts could not be loaded.',
    es: 'No se han podido cargar tus cuentas.',
  },

  add: { en: 'Add', es: 'Añadir' },
  addAccount: { en: 'Add account', es: 'Añadir cuenta' },

  investments: { en: 'Investments', es: 'Inversiones' },
  cash: { en: 'Cash', es: 'Efectivo' },
  savings: { en: 'Savings', es: 'Ahorro' },

  // Followed by the last four characters, such as "Ending in 4821".
  endingIn: { en: 'Ending in', es: 'Termina en' },
  closed: { en: 'Closed', es: 'Cerradas' },
  // Followed by a date.
  closedOn: { en: 'closed', es: 'cerrada el' },
  closedSince: { en: 'Closed', es: 'Cerrada' },

  bank: { en: 'Bank or broker', es: 'Banco o bróker' },
  choose: { en: 'Choose one', es: 'Elige uno' },
  yours: { en: 'Yours', es: 'Los tuyos' },
  wellKnown: { en: 'Well known', es: 'Conocidos' },
  another: { en: 'Another one', es: 'Otro' },
  bankName: { en: 'Name of the bank or broker', es: 'Nombre del banco o bróker' },
  bankNameHint: {
    en: 'The new name is used for all your accounts there.',
    es: 'El nombre nuevo vale para todas tus cuentas allí.',
  },
  type: { en: 'Type', es: 'Tipo' },
  paysFrom: { en: 'Pays from', es: 'Paga desde' },
  newCash: { en: 'A new cash account', es: 'Una cuenta de efectivo nueva' },
  name: { en: 'Name (optional)', es: 'Nombre (opcional)' },
  nameHint: {
    en: 'Without a name, it is called {type}.',
    es: 'Sin nombre, se llama {type}.',
  },
  lastFour: {
    en: 'Last 4 characters of the number (optional)',
    es: 'Últimos 4 caracteres del número (opcional)',
  },
  lastFourHint: {
    en: 'Paste the whole number if you like. Only these 4 are saved.',
    es: 'Puedes pegar el número entero. Solo se guardan estos 4.',
  },

  bankMissing: { en: 'Choose a bank or broker.', es: 'Elige un banco o bróker.' },
  bankNameMissing: { en: 'Write its name.', es: 'Escribe su nombre.' },
  lastFourShort: { en: 'Write all 4, or none.', es: 'Escribe los 4, o ninguno.' },

  closeHint: {
    en: 'Closing it only hides it here. Nothing changes at the bank.',
    es: 'Cerrar la cuenta la oculta aquí. En el banco no cambia nada.',
  },
  closeAccount: { en: 'Close account', es: 'Cerrar cuenta' },
  reopenAccount: { en: 'Reopen account', es: 'Reabrir cuenta' },
  deleteAccount: { en: 'Delete account', es: 'Borrar cuenta' },
  deleteQuestion: { en: 'Delete {name}?', es: '¿Borrar {name}?' },
  deleteText: {
    en: 'It disappears from the app for good. Nothing changes at the bank.',
    es: 'Desaparece de la app para siempre. En el banco no cambia nada.',
  },

  // Why the app did not do something.
  notSaved: {
    en: 'It was not saved. Try again.',
    es: 'No se ha guardado. Vuelve a intentarlo.',
  },
  looksTheSame: {
    en: 'You already have an open account like this at this bank. Give this one a name, or the last 4 characters of its number.',
    es: 'Ya tienes una cuenta abierta igual en este banco. Ponle a esta un nombre, o los últimos 4 caracteres de su número.',
  },
  cashLooksTheSame: {
    en: 'You already have a cash account at this bank. Choose it in “Pays from”, or give it a name first.',
    es: 'Ya tienes una cuenta de efectivo en este banco. Elígela en «Paga desde», o ponle antes un nombre.',
  },
  cashNotAvailable: {
    en: 'That cash account is no longer available. Choose another one.',
    es: 'Esa cuenta de efectivo ya no está disponible. Elige otra.',
  },
  cashInUse: {
    en: 'These accounts pay from it: {names}. Close them first.',
    es: 'Estas cuentas pagan desde ella: {names}. Ciérralas antes.',
  },
  cashInUseDelete: {
    en: 'These accounts pay from it: {names}. Delete them first.',
    es: 'Estas cuentas pagan desde ella: {names}. Bórralas antes.',
  },
  bankExists: {
    en: 'You already have a bank or broker with that name.',
    es: 'Ya tienes un banco o bróker con ese nombre.',
  },
} satisfies Texts;