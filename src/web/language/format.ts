import type { Language } from './language';
import { useLanguage } from './LanguageProvider';

// English as written in Ireland: euros, and the day before the month.
const locales: Record<Language, string> = { en: 'en-IE', es: 'es-ES' };

const euros: Intl.NumberFormatOptions = { style: 'currency', currency: 'EUR' };
const percent: Intl.NumberFormatOptions = {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
};
// A gain shows its + too. Zero has no sign.
const withSign: Intl.NumberFormatOptions = { signDisplay: 'exceptZero' };

function formatNumber(value: string, language: Language, options: Intl.NumberFormatOptions) {
  // Checked because Intl would turn an empty text into 0, and that would be a wrong figure.
  if (!/^-?\d+(\.\d+)?$/.test(value)) throw new Error(`Not an exact decimal: "${value}"`);
  const format = new Intl.NumberFormat(locales[language], {
    useGrouping: 'always',
    signDisplay: 'negative',
    ...options,
  });
  // The value stays text. As a JavaScript number, a long amount would lose its last digits.
  return format.format(value as Intl.StringNumericLiteral).replace('-', '−');
}

// Exact decimals as text, such as '1234.5'. Only what is shown is rounded, to cents.
export const formatAmount = (value: string, language: Language) =>
  formatNumber(value, language, euros);
export const formatGain = (value: string, language: Language) =>
  formatNumber(value, language, { ...euros, ...withSign });

// Fractions as text: '0.163' is 16.3%.
export const formatPercentage = (value: string, language: Language) =>
  formatNumber(value, language, percent);
export const formatPercentageGain = (value: string, language: Language) =>
  formatNumber(value, language, { ...percent, ...withSign });

// A day, such as '2027-01-31'. It is the same day in every time zone.
export function formatDate(day: string, language: Language) {
  const format = new Intl.DateTimeFormat(locales[language], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return format.format(new Date(day));
}

// A moment, such as '2026-11-03T23:30:00Z', as the day that it was for the user.
export function formatMoment(moment: string, language: Language) {
  const format = new Intl.DateTimeFormat(locales[language], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return format.format(new Date(moment));
}

// The same functions, for the current language: `const format = useFormat()`.
export function useFormat() {
  const { language } = useLanguage();
  return {
    amount: (value: string) => formatAmount(value, language),
    gain: (value: string) => formatGain(value, language),
    percentage: (value: string) => formatPercentage(value, language),
    percentageGain: (value: string) => formatPercentageGain(value, language),
    date: (day: string) => formatDate(day, language),
    moment: (moment: string) => formatMoment(moment, language),
  };
}