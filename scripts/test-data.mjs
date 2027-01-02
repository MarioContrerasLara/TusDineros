// Loads the generated test data, or empties the database to start again. Never for PROD: this script
// refuses by itself, whatever the workflow that calls it does.
//   load:  adds the records that are missing, gives `main` the address that signs in, and reports it.
//          It also encrypts what the generator marked, with the key in DATA_KEY
//   empty: deletes everything; the migrations and "load" then create it again
//
//   node test-data.mjs load --config wrangler.json --file test-data.sql --settings config.json \
//     --remote|--local [--persist-to DIR]
//   node test-data.mjs empty --config wrangler.json --remote|--local [--persist-to DIR]
//
// --settings is the deployer's config.json. A local copy needs none, because its users are pretend.
import { Buffer } from 'node:buffer';
import {
  appendFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';
import { encrypt } from '../src/server/encryption.ts';
import { name, openDatabase, options, quote, stop } from './database.mjs';
import { keyFor } from './encryption-key.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { ...options, file: { type: 'string' }, settings: { type: 'string' } },
});
const [action] = positionals;
if (!['load', 'empty'].includes(action)) stop('say load or empty');

const { environment, sql, runFile, empty } = openDatabase(values);
if (!['dev', 'uat', 'local'].includes(environment)) {
  stop('test data is only for DEV, UAT and local copies, never for PROD');
}

if (action === 'empty') {
  empty();
  process.stdout.write('The database is empty.\n');
  process.exit(0);
}

// For people: in the log, and on the page of the run when GitHub runs this.
function report(text) {
  process.stdout.write(`${text}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
}

if (!values.file) stop('give --file');
if (!existsSync(values.file)) {
  report('This version has no test data.');
  process.exit(0);
}

// The first line of the file says what is in it: see test-data/sql.ts. It was written by the version
// being deployed, so nothing in it is used before checking how it looks.
function describe(text) {
  let about = {};
  try {
    about = JSON.parse(text.split('\n', 1)[0].replace('-- ', ''));
  } catch {
    // Refused below, like any other first line that is not as expected.
  }
  const areNames = (list) =>
    Array.isArray(list) && list.length && list.every((item) => /^[a-z][a-z0-9_-]*$/.test(item));
  if (!areNames(about.cases) || !areNames(about.tables) || !/^[0-9a-f-]{36}$/.test(about.main)) {
    stop('the test data cannot be read. Upgrade the version in your private repository.');
  }
  return about;
}

// The address that `main` signs in with. It is private: never print it, also not in an error.
function signInAddress() {
  if (environment === 'local') return 'pretend-a@example.com';
  if (!values.settings) stop('give --settings, the config.json of the deployment');
  let settings;
  try {
    settings = JSON.parse(readFileSync(values.settings, 'utf8'));
  } catch {
    stop('config.json cannot be read');
  }
  const first = settings.invited_emails?.[environment]?.[0];
  // The app compares addresses in this form: see src/server/features/user/login.ts.
  const address = typeof first === 'string' ? first.trim().toLowerCase() : '';
  if (!address.includes('@')) stop(`config.json has no invited address for ${environment}`);
  return address;
}

// The old record of the address keeps its data, under an address that nobody can sign in with.
function giveAddressTo(main, address) {
  const folder = mkdtempSync(join(tmpdir(), 'test-data-'));
  const file = join(folder, 'main.sql');
  try {
    writeFileSync(
      file,
      `UPDATE users SET login = 'replaced-' || lower(id) || '@example.com'
         WHERE login = ${quote(address)} AND id <> ${quote(main)};
       UPDATE users SET login = ${quote(address)}
         WHERE id = ${quote(main)} AND login <> ${quote(address)};`,
      { mode: 0o600 },
    );
    return runFile(file, { silent: true });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

// The generator has no key, so it marks what must be encrypted: see test-data/sql.ts.
async function encryptMarked(text) {
  const mark = /'encrypt:([a-z_]+\.[a-z_]+:[0-9a-f-]{36}):([A-Za-z0-9+/=]*)'/g;
  const marks = [...text.matchAll(mark)];
  if (!marks.length) return text;
  const key = await keyFor(environment);
  const encrypted = await Promise.all(
    marks.map(([, place, content]) =>
      encrypt(key, place, Buffer.from(content, 'base64').toString('utf8')),
    ),
  );
  return text.replace(mark, () => quote(encrypted.shift()));
}

function runText(text) {
  const folder = mkdtempSync(join(tmpdir(), 'test-data-'));
  const file = join(folder, 'test-data.sql');
  try {
    writeFileSync(file, text, { mode: 0o600 });
    runFile(file);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const generated = readFileSync(values.file, 'utf8');
const { main, cases, tables } = describe(generated);
const ready = await encryptMarked(generated);
const address = signInAddress();
const count = () =>
  sql(
    `SELECT ${tables.map((table) => `(SELECT count(*) FROM ${name(table)}) AS ${name(table)}`)}`,
  )[0];

const before = count();
runText(ready);
if (!sql(`SELECT 1 FROM users WHERE id = ${quote(main)}`).length) {
  stop('the user "main" was not created, because another record has its address');
}
if (!giveAddressTo(main, address)) {
  stop(
    '"main" could not get the address that signs in. The reason is hidden, to protect the address',
  );
}
const after = count();

const added = tables.reduce((sum, table) => sum + after[table] - before[table], 0);
report(
  [
    '### Test data',
    '',
    added ? `**Records added: ${added}**` : '**Nothing was added.**',
    '',
    `Cases: ${cases.map((item) => `\`${item}\``).join(', ')}`,
    '',
    '| Table | Rows now | Added |',
    '|---|---|---|',
    ...tables.map((table) => `| ${table} | ${after[table]} | ${after[table] - before[table]} |`),
    '',
  ].join('\n'),
);