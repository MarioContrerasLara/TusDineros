// Keeps the DEV database usable when pull requests replace each other. Only ever for DEV.
//   prepare: empties the database if it holds a migration that the new deployment does not have,
//            or has with other content
//   record:  remembers the content of the migrations that were just applied
//
//   node dev-database.mjs prepare|record --config wrangler.json --remote|--local [--persist-to DIR]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    config: { type: 'string' },
    remote: { type: 'boolean' },
    local: { type: 'boolean' },
    'persist-to': { type: 'string' },
  },
});
const [action] = positionals;

function stop(message) {
  process.stderr.write(`STOP: ${message}\n`);
  process.exit(1);
}

if (!['prepare', 'record'].includes(action)) stop('say prepare or record');
if (!values.config || Boolean(values.remote) === Boolean(values.local)) {
  stop('give --config and either --remote or --local');
}

const config = JSON.parse(readFileSync(values.config, 'utf8'));
if (!['dev', 'local'].includes(config.vars?.APP_ENV)) stop('this is only for the DEV database');

const wrangler = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../node_modules/wrangler/bin/wrangler.js',
);
function sql(command) {
  const args = [wrangler, 'd1', 'execute', 'DB', '--config', values.config, '--json'];
  args.push(values.remote ? '--remote' : '--local', '--command', command);
  if (values['persist-to']) args.push('--persist-to', values['persist-to']);
  const output = execFileSync(process.execPath, args, {
    encoding: 'utf8',
    env: { ...process.env, CI: '1' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return JSON.parse(output.slice(output.indexOf('['))).at(-1).results;
}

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

const quote = (text) => `'${text.replaceAll("'", "''")}'`;
const name = (text) => `"${text.replaceAll('"', '""')}"`;
const objects = () =>
  sql(
    "SELECT type, name FROM sqlite_master WHERE type IN ('table', 'view', 'trigger') " +
      "AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name NOT LIKE '\\_cf\\_%' ESCAPE '\\'",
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
const all = objects();
for (const object of all.filter((object) => object.type !== 'table')) {
  sql(`DROP ${object.type.toUpperCase()} IF EXISTS ${name(object.name)}`);
}
// A table can only be dropped once no other table refers to it.
let remaining = all.filter((object) => object.type === 'table').map((object) => object.name);
while (remaining.length) {
  const referred = new Set(
    remaining.flatMap((table) =>
      sql(`SELECT "table" AS target FROM pragma_foreign_key_list(${quote(table)})`)
        .map((row) => row.target)
        .filter((target) => target !== table),
    ),
  );
  const free = remaining.filter((table) => !referred.has(table));
  if (!free.length) stop('tables refer to each other in a circle; empty the DEV database by hand');
  sql(free.map((table) => `DROP TABLE ${name(table)}`).join('; '));
  remaining = remaining.filter((table) => !free.includes(table));
}