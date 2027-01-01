// Turns the cases into one SQL file that adds only what is missing.
import type { Case, Feature, Row } from './case.ts';
import { features as allFeatures } from './cases/index.ts';
import { idOf } from './random.ts';

// A quote inside a text is written twice, or the text would end there.
function literal(value: string | number | null) {
  if (value === null) return 'NULL';
  return typeof value === 'number' ? String(value) : `'${value.replaceAll("'", "''")}'`;
}

// One statement per row: D1 refuses statements of more than 100,000 bytes.
function insert({ table, values }: Row) {
  const columns = Object.keys(values).join(', ');
  const literals = Object.values(values).map(literal).join(', ');
  return `INSERT INTO ${table} (${columns}) VALUES (${literals}) ON CONFLICT DO NOTHING;`;
}

export const casesOf = (seed: number, features: Feature[] = allFeatures): Case[] =>
  features.flatMap((feature) => feature(seed));

export function testData(seed: number, features?: Feature[]) {
  const cases = casesOf(seed, features);
  // Read by scripts/test-data.mjs, possibly of another version: add to it, but keep what is there.
  const about = {
    seed,
    main: idOf(seed, 'main'),
    cases: cases.map(({ name }) => name),
    tables: [...new Set(cases.flatMap(({ rows }) => rows.map(({ table }) => table)))],
  };
  return [
    `-- ${JSON.stringify(about)}`,
    '-- Invented data, written by test-data/generate.ts.',
    ...cases.flatMap(({ name, rows }) => ['', `-- ${name}`, ...rows.map(insert)]),
    '',
  ].join('\n');
}