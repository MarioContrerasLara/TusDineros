// Rules for every file: UTF-8 without a byte order mark, LF line endings, no final newline.
// Rejects email addresses that are not examples, so none is published by accident.
// Also checks Prettier formatting, because Prettier on its own insists on a final newline.
// `npm run lint` checks. `npm run format` (--fix) rewrites the files.
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import process from 'node:process';
import { TextDecoder } from 'node:util';
import * as prettier from 'prettier';

const binary = new Set(
  '.png .jpg .jpeg .gif .webp .ico .woff .woff2 .pdf .zip .xls .xlsx'.split(' '),
);
const fix = process.argv.includes('--fix');
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

const files = execFileSync(
  'git',
  ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  {
    encoding: 'utf8',
  },
)
  .split('\0')
  .filter((file) => file && existsSync(file) && lstatSync(file).isFile())
  .filter((file) => !binary.has(extname(file).toLowerCase()));

function decode(file) {
  try {
    const text = decoder.decode(readFileSync(file));
    return text.includes('\0') ? null : text;
  } catch {
    return null;
  }
}

async function format(file, text) {
  const info = await prettier.getFileInfo(file, { ignorePath: '.prettierignore' });
  if (info.ignored || !info.inferredParser) return text;
  const options = await prettier.resolveConfig(file, { editorconfig: true });
  return prettier.format(text, { ...options, filepath: file });
}

// Files written by tools from third-party packages.
const emailExempt = new Set(['package-lock.json']);
const exampleDomain = /^(.+\.)?example\.(com|org|net)$|^users\.noreply\.github\.com$/i;
const realEmails = (text) =>
  [...text.matchAll(/[\w.+-]+@((?:[\w-]+\.)+[a-z]{2,})/gi)].filter(
    ([address, domain]) => !exampleDomain.test(domain) && address !== 'noreply@anthropic.com',
  );

let failures = 0;
let fixed = 0;
function fail(file, problem) {
  process.stderr.write(`${file}: ${problem}\n`);
  failures += 1;
}

for (const file of files) {
  const text = decode(file);
  if (text === null) {
    // Guessing the original encoding could corrupt the file, so this is never fixed here.
    fail(file, 'not UTF-8 text');
    continue;
  }

  const emails = emailExempt.has(file) ? [] : realEmails(text);
  if (emails.length) {
    // The address is not printed, because logs are public.
    const line = text.slice(0, emails[0].index).split('\n').length;
    fail(file, `line ${line} has an email address; use one at example.com`);
  }

  const problems = [];
  let wanted = text;
  if (wanted.startsWith('\uFEFF')) {
    problems.push('has a byte order mark');
    wanted = wanted.slice(1);
  }
  if (wanted.includes('\r')) {
    problems.push('has CR line endings');
    wanted = wanted.replace(/\r\n?/g, '\n');
  }
  if (/\n[ \t]*$/.test(wanted)) problems.push('ends with a newline');

  try {
    const formatted = await format(file, wanted);
    const trimmed = (value) => value.replace(/(\n[ \t]*)+$/, '');
    if (trimmed(formatted) !== trimmed(wanted)) problems.push('is not formatted');
    wanted = trimmed(formatted);
  } catch (error) {
    fail(file, `cannot be formatted: ${error.message.split('\n')[0]}`);
    continue;
  }

  if (wanted === text) continue;
  if (fix) {
    writeFileSync(file, wanted);
    fixed += 1;
  } else {
    fail(file, problems.join(', '));
  }
}

if (fix) process.stdout.write(`${fixed} of ${files.length} files rewritten\n`);
if (failures) {
  process.stderr.write(`${failures} problem(s). Most are fixed by: npm run format\n`);
  process.exit(1);
}
if (!fix) process.stdout.write(`${files.length} files follow the rules\n`);