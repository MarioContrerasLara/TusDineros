// Keeps the DEV database usable when pull requests replace each other. Only ever for DEV.
//   prepare: empties the database if it holds a migration that the new deployment does not have,
//            or has with other content
//   record:  remembers the content of the migrations that were just applied
//
//   node dev-database.mjs prepare|record --config wrangler.json --remote|--local [--persist-to DIR]
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';
import { openDatabase, options, quote, stop } from './database.mjs';

const { values, positionals } = parseArgs({ allowPositionals: true, options });
const [action] = positionals;
if (!['prepare', 'record'].includes(action)) stop('say prepare or record');

const { config, environment, sql, objects, empty } = openDatabase(values);
if (!['dev', 'local'].includes(environment)) stop('this is only for the DEV database');

const directory = join(dirname(values.config), config.d1_databases[0].migrations_dir);
const migrations = new Map(
  readdirSync(directory)
    .filter((file) => file.endsWith('.sql'))
    .map((file) => [
      file,
      createHash('sha256')
        .update(readFileSync(join(directory, file)))
        .digest('hex'),
    ]),
);

const record = '_deploy_migrations';

if (action === 'record') {
  const rows = [...migrations].map(([file, hash]) => `(${quote(file)}, ${quote(hash)})`);
  sql(`CREATE TABLE IF NOT EXISTS ${record} (name TEXT PRIMARY KEY, sha256 TEXT NOT NULL)`);
  if (rows.length) sql(`INSERT OR REPLACE INTO ${record} (name, sha256) VALUES ${rows.join(', ')}`);
  process.exit(0);
}

const tables = new Set(
  objects()
    .filter((object) => object.type === 'table')
    .map((object) => object.name),
);
const applied = tables.has('d1_migrations') ? sql('SELECT name FROM d1_migrations') : [];
const recorded = tables.has(record) ? sql(`SELECT name, sha256 FROM ${record}`) : [];
const stale =
  applied.some((row) => !migrations.has(row.name)) ||
  recorded.some(
    (row) => applied.some((a) => a.name === row.name) && migrations.get(row.name) !== row.sha256,
  );

if (!stale) {
  process.stdout.write('The database fits this deployment and is kept.\n');
  process.exit(0);
}

process.stdout.write('The database holds another migration. Emptying it.\n');
empty();