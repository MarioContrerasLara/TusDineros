import { describe, expect, it } from 'vitest';
import { isLastFour, lastFourOf, looksLike } from './accounts';
import { listedByName, listedInstitutions, nameOfListed } from './institutions';

describe('the last four characters of a number', () => {
  it.each([
    ['ES00 0000 0000 0000 0000 4821', '4821'],
    ['ES0000000000000000004821', '4821'],
    ['DE00-1234-567a', '567a'],
    ['12.345.678', '5678'],
    ['  4821  ', '4821'],
    ['21', '21'],
    ['', ''],
    [' - ', ''],
  ])('of "%s" are "%s"', (number, last) => {
    expect(lastFourOf(number)).toBe(last);
    expect(isLastFour(last)).toBe(last.length === 4);
  });

  // The form keeps only these after every letter, so typing a whole number must work too.
  it('are right while somebody types the whole number', () => {
    const typed = [...'ES00 0000 4821'].reduce((kept, next) => lastFourOf(kept + next), '');

    expect(typed).toBe('4821');
  });
});

describe('two accounts look the same', () => {
  const cash = { type: 'cash', name: null, lastFour: null } as const;

  it.each([
    [cash, cash, true],
    [cash, { ...cash, name: 'Holidays' }, false],
    [cash, { ...cash, lastFour: '4822' }, false],
    [cash, { ...cash, type: 'savings' as const }, false],
    [{ ...cash, name: 'Holidays' }, { ...cash, name: 'HOLIDAYS' }, true],
  ])('%j and %j: %s', (a, b, same) => {
    expect(looksLike(a, b)).toBe(same);
  });
});

describe('the list of banks', () => {
  it('has every ID and name once, in the order that they are shown', () => {
    const names = listedInstitutions.map(({ name }) => name);

    expect(new Set(listedInstitutions.map(({ id }) => id)).size).toBe(names.length);
    expect(names).toEqual([...new Set(names)].toSorted(new Intl.Collator('en').compare));
  });

  it('finds one by its name, however it is written', () => {
    expect(listedByName(' openBANK ')).toBe('openbank');
    expect(listedByName('Village bank')).toBeUndefined();
    expect(nameOfListed('openbank')).toBe('Openbank');
  });
});