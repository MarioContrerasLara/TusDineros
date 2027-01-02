// Makes sure that a deployment has the key that the database was encrypted with. With another one,
// the app could not read what is there, and would mix in texts of the wrong key.
//   check:    before the migrations. Stops when the key cannot read the word in the database
//   remember: after the migrations. Encrypts that word, the first time
//
//   DATA_KEY=... node data-key.mjs check|remember --config wrangler.json \
//     --remote|--local [--persist-to DIR]
import process from 'node:process';
import { parseArgs } from 'node:util';
import { decrypt, encrypt } from '../src/server/encryption.ts';
import { openDatabase, options, quote, stop } from './database.mjs';
import { keyFor } from './encryption-key.mjs';

const { values, positionals } = parseArgs({ allowPositionals: true, options });
const [action] = positionals;
if (!['check', 'remember'].includes(action)) stop('say check or remember');

const { environment, sql, objects } = openDatabase(values);
const key = await keyFor(environment);
const place = 'encryption_check.word:1';

const exists = objects().some(({ name }) => name === 'encryption_check');
const stored = exists ? sql('SELECT word FROM encryption_check WHERE id = 1')[0]?.word : undefined;

if (stored) {
  try {
    await decrypt(key, place, stored);
  } catch {
    stop(
      'DATA_KEY is not the key that this database was encrypted with. Nothing was changed. ' +
        'Put the right one back: see docs/deploy.md.',
    );
  }
  process.stdout.write('The encryption key is the right one.\n');
} else if (action === 'remember') {
  if (!exists) stop('the database has no encryption_check table');
  const word = await encrypt(key, place, 'readable');
  sql(`INSERT INTO encryption_check (id, word) VALUES (1, ${quote(word)})`);
  process.stdout.write('From now on, this database only accepts this encryption key.\n');
} else {
  process.stdout.write('Nothing is encrypted in this database yet.\n');
}