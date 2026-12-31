# 0019. One file format: UTF-8, LF, no final newline

Status: accepted, 2026-12-30

## Context

The owner wants every file in the repository to look the same and none to end with an empty line.

## Decision

Every text file is UTF-8 without a byte order mark, uses LF line endings and stops right after its last character. `npm run lint` checks this on every pull request, and `npm run format` fixes it. Git and editor settings help avoid mistakes.

## Alternatives

- **One final newline:** the usual convention, and what most tools write. The owner prefers no empty last line in the editor.

## Consequences

Prettier always adds a final newline, so `scripts/check-files.mjs` runs it and removes the newline. Tools that rewrite files, such as npm and Dependabot, may add it back; run `npm run format` afterwards. Git shows "No newline at end of file" in diffs. A future test that needs another encoding, such as a sample broker export, must create it while the test runs.