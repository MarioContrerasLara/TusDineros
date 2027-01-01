// Two features built at the same time can pick the same number. The one merged second then fails
// here as soon as it is updated with main, and its file takes the next number.
import { readdirSync } from 'node:fs';
import { expect, test } from 'vitest';

test('migrations are numbered one by one, without repeats or gaps', () => {
  const files = readdirSync('migrations').filter((file) => file !== 'README.md');
  const numbers = files.map((file) => /^(\d{4})_[a-z0-9_]+\.sql$/.exec(file)?.[1] ?? file).sort();

  expect(numbers).toEqual(files.map((_, index) => String(index + 1).padStart(4, '0')));
});