import type { Texts } from '../../language/language';

export const buildingBlocksTexts = {
  title: { en: 'Building blocks', es: 'Componentes' },
  about: {
    en: 'The pieces of the screens, for development',
    es: 'Las piezas de las pantallas, para desarrollo',
  },
  intro: {
    en: 'Every piece the screens are made of. All the data is invented.',
    es: 'Todas las piezas con las que se hacen las pantallas. Los datos son inventados.',
  },

  buttons: { en: 'Buttons', es: 'Botones' },
  notAvailable: { en: 'Not available', es: 'No disponible' },
  deleteExample: { en: 'Delete', es: 'Borrar' },
  confirmTitle: { en: 'Delete the example?', es: '¿Borrar el ejemplo?' },
  confirmText: {
    en: 'This only shows the question. Nothing is deleted.',
    es: 'Solo enseña la pregunta. No se borra nada.',
  },

  choice: { en: 'Choice', es: 'Selector' },
  month: { en: 'Month', es: 'Mes' },
  year: { en: 'Year', es: 'Año' },
  all: { en: 'All', es: 'Todo' },

  fields: { en: 'Fields', es: 'Campos' },
  asset: { en: 'Asset', es: 'Activo' },
  assetHint: { en: 'The name or the ISIN.', es: 'El nombre o el ISIN.' },
  account: { en: 'Account', es: 'Cuenta' },
  brokerA: { en: 'Broker A', es: 'Bróker A' },
  brokerB: { en: 'Broker B', es: 'Bróker B' },
  date: { en: 'Date', es: 'Fecha' },
  units: { en: 'Units', es: 'Unidades' },
  unitsError: {
    en: 'Enter a number of units above zero.',
    es: 'Escribe un número de unidades mayor que cero.',
  },
  price: { en: 'Price (€)', es: 'Precio (€)' },

  messages: { en: 'Messages', es: 'Mensajes' },
  info: {
    en: 'The price of Northwind Index Fund is 3 days old.',
    es: 'El precio de Northwind Index Fund es de hace 3 días.',
  },
  success: { en: 'Purchase saved.', es: 'Compra guardada.' },
  error: {
    en: 'The purchase was not saved. Try again.',
    es: 'La compra no se ha guardado. Vuelve a intentarlo.',
  },

  investments: { en: 'List', es: 'Lista' },
  transactions: { en: 'List with icons', es: 'Lista con iconos' },
  purchase: { en: 'Purchase', es: 'Compra' },
  deposit: { en: 'Deposit', es: 'Ingreso' },

  facts: { en: 'Details', es: 'Detalles' },
  feeName: { en: 'Fee', es: 'Comisión' },

  table: { en: 'Table', es: 'Tabla' },
  holdings: { en: 'Example holdings', es: 'Cartera de ejemplo' },
  cost: { en: 'Cost', es: 'Coste' },
  value: { en: 'Value', es: 'Valor' },
  gain: { en: 'Gain', es: 'Ganancia' },
  total: { en: 'Total', es: 'Total' },
  etf: { en: 'ETF', es: 'ETF' },
  bondEtf: { en: 'Bond ETF', es: 'ETF de bonos' },
  fund: { en: 'Index fund', es: 'Fondo indexado' },
  crypto: { en: 'Crypto', es: 'Criptomoneda' },

  formats: { en: 'Amounts, percentages and dates', es: 'Importes, porcentajes y fechas' },
  amount: { en: 'Amount', es: 'Importe' },
  longAmount: { en: 'Very long amount', es: 'Importe muy largo' },
  loss: { en: 'Loss', es: 'Pérdida' },
  percentage: { en: 'Percentage', es: 'Porcentaje' },

  empty: { en: 'Nothing to show', es: 'Sin datos' },
  noAccounts: { en: 'No accounts yet', es: 'Todavía no hay cuentas' },
  noAccountsText: {
    en: 'Add the broker or bank where you keep your money. Your purchases will then appear here.',
    es: 'Añade el bróker o banco donde tienes tu dinero. Después, tus compras aparecerán aquí.',
  },
  addAccount: { en: 'Add account', es: 'Añadir cuenta' },

  loading: { en: 'Loading', es: 'Cargando' },
} satisfies Texts;