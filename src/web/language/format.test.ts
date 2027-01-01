import { describe, expect, it } from 'vitest';
import {
  formatAmount,
  formatDate,
  formatGain,
  formatPercentage,
  formatPercentageGain,
} from './format';

// Spanish has a space that never breaks the line before € and %. It looks the same as a normal one.
const nbsp = '\u00a0';

// The table in docs/features/0.6-base-design.md, then more cases.
describe('figures and dates', () => {
  it.each([
    ['amount', formatAmount, '1234.50', '€1,234.50', `1.234,50${nbsp}€`],
    ['gain', formatGain, '791.44', '+€791.44', `+791,44${nbsp}€`],
    ['loss', formatGain, '-82.20', '−€82.20', `−82,20${nbsp}€`],
    ['percentage', formatPercentageGain, '0.163', '+16.3%', `+16,3${nbsp}%`],
    ['date', formatDate, '2027-01-31', '31 Jan 2027', '31 ene 2027'],

    ['amount below zero', formatAmount, '-1234.5', '−€1,234.50', `−1.234,50${nbsp}€`],
    ['percentage below zero', formatPercentageGain, '-0.0275', '−2.8%', `−2,8${nbsp}%`],
    ['percentage without a sign', formatPercentage, '0.65', '65.0%', `65,0${nbsp}%`],
    ['zero, which has no sign', formatGain, '0.00', '€0.00', `0,00${nbsp}€`],
    ['less than a cent, which is shown as zero', formatAmount, '-0.004', '€0.00', `0,00${nbsp}€`],
    ['half a cent, which is rounded up', formatAmount, '1.005', '€1.01', `1,01${nbsp}€`],
    ['first day of a year', formatDate, '2027-01-01', '1 Jan 2027', '1 ene 2027'],
  ])('writes a %s in both languages', (_, format, value, english, spanish) => {
    expect(format(value, 'en')).toBe(english);
    expect(format(value, 'es')).toBe(spanish);
  });

  it('never loses digits', () => {
    const long = '12345678901234567890.12';

    expect(formatAmount(long, 'en')).toBe('€12,345,678,901,234,567,890.12');
    expect(formatAmount(long, 'es')).toBe(`12.345.678.901.234.567.890,12${nbsp}€`);
  });

  it.each(['', ' ', 'abc', '1,5', '1e3', '0x10', 'Infinity'])(
    'refuses "%s" instead of showing a wrong figure',
    (value) => {
      expect(() => formatAmount(value, 'en')).toThrow('Not an exact decimal');
    },
  );
});