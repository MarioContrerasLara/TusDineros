// What the scripts that change the database of a deployment share: running SQL through Wrangler, and
// emptying a database. Each script decides for itself which environments it refuses.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

export function stop(message) {
  process.stderr.write(`STOP: ${message}\n`);
  process.exit(1);
}

export const quote = (text) => `'${text.replaceAll("'", "''")}'`;
export const name = (text) => `"${text.replaceAll('"', '""')}"`;

// The options every one of these scripts takes.
export const options = {
  config: { type: 'string' },
  remote: { type: 'boolean' },
  local: { type: 'boolean' },
  'persist-to': { type: 'string' },
};

export function openDatabase(values) {
  if (!values.config || Boolean(values.remote) === Boolean(values.local)) {
    stop('give --config and either --remote or --local');
  }
  // Read this way because the configuration of a local copy, wrangler.jsonc, has comments.
  const { config, error } = ts.parseConfigFileTextToJson(
    values.config,
    readFileSync(values.config, 'utf8'),
  );
  if (error) stop(`${values.config} cannot be read`);

  const wrangler = resolve(
    dirname(fileURLToPath(import.meta.url)),
    '../node_modules/wrangler/bin/wrangler.js',
  );
  function execute(what, { silent = false } = {}) {
    const args = [wrangler, 'd1', 'execute', 'DB', '--config', values.config, '--json', '--yes'];
    args.push(values.remote ? '--remote' : '--local', ...what);
    if (values['persist-to']) args.push('--persist-to', values['persist-to']);
    try {
      return execFileSync(process.execPath, args, {
        encoding: 'utf8',
        env: { ...process.env, CI: '1' },
        stdio: ['ignore', 'pipe', silent ? 'ignore' : 'inherit'],
        maxBuffer: 100 * 1024 * 1024,
      });
    } catch (failure) {
      // The caller then cleans up, and says something safe.
      if (silent) return undefined;
      return stop(`Wrangler failed: ${failure.stdout}`);
    }
  }

  // Runs SQL, and gives back the rows of the last statement.
  function sql(command) {
    const output = execute(['--command', command]);
    return JSON.parse(output.slice(output.indexOf('['))).at(-1).results;
  }

  // Runs a file as a whole: if one statement fails, none of them counts. With silent, nothing that
  // Wrangler says is shown, and a failure gives back false instead of stopping.
  const runFile = (file, settings) => execute(['--file', file], settings) !== undefined;

  const objects = () =>
    sql(
      "SELECT type, name FROM sqlite_master WHERE type IN ('table', 'view', 'trigger') " +
        "AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name NOT LIKE '\\_cf\\_%' ESCAPE '\\'",
    );

  // Deletes everything, also the record of which migrations were applied. They then all run again.
  function empty() {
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
      if (!free.length) stop('tables refer to each other in a circle; empty the database by hand');
      sql(free.map((table) => `DROP TABLE ${name(table)}`).join('; '));
      remaining = remaining.filter((table) => !free.includes(table));
    }
  }

  return { config, environment: config.vars?.APP_ENV, sql, runFile, objects, empty };
}