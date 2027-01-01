// Writes the test data to a file, and nothing else: it never contacts a database.
//
//   node test-data/generate.ts FILE
//
// The deployment workflow of other versions calls it exactly like this, so the name of this file and
// its argument must stay.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import process from 'node:process';
import { testData } from './sql.ts';

// The same in DEV, UAT and every temporary copy, so that what you see in one is also in the others.
const seed = 1;

const [file] = process.argv.slice(2);
if (!file) {
  process.stderr.write('STOP: say which file to write\n');
  process.exit(1);
}
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, testData(seed));