# Working on TusDineros

Rules for every Claude session and helper in this repository. The reasons are in the [plan](docs/plan.md) and the [decisions](docs/decisions/README.md).

## Always

- **Spec first.** No code for a feature until its spec in `docs/features` is approved, which means merged into `main`.
- **Every spec says how to test it.** Step by step: what to do, what appears and who checks it, as in the [template](docs/features/_template.md). Before handing over, do the steps and correct the spec.
- **Never push to `main`.** Use a branch and a pull request. Only the owner merges.
- **Titles create versions.** A pull request title starts with `feature:`, `fix:`, `chore:` or `docs:`. Use the word "feature" only for a finished feature, because it creates the next middle version.
- **This repository is public.** No names, email addresses, domains, account IDs or settings of a real deployment, in files, commits or pull requests. Write "the owner" and `example.com`.
- **No real financial data and no secrets.** All examples and test data are invented.
- **Files** are UTF-8 with LF and no final newline. `npm run format` fixes them.
- **Tests come with the code.** Each worked example in a spec becomes a test. Run `npm run check` before every commit, and `npm run e2e` before handing over.

## Where things go

| What | Where |
|---|---|
| API of a feature | `src/server/features/NAME/` |
| Screens of a feature | `src/web/features/NAME/`, and one line in the lists of `src/web/App.tsx` |
| Texts of a feature, in English and Spanish | `texts.ts` next to its screens, never inside a screen |
| Buttons, fields, tables and other shared components, and the texts they share | `src/web/ui/`. Look at the Building blocks page before making a new one |
| Amounts, percentages and dates on a screen | `useFormat()` from `src/web/language/format.ts` |
| Browser tests of a feature | `e2e/NAME.spec.ts` |
| Financial rules and calculations | `src/domain/`, without Cloudflare, server or interface code |
| Database changes | the next number in `migrations/` |
| Names, notes and numbers that a user types | Encrypted with `src/server/encryption.ts` before they are saved. In test data: `{ encrypt: 'text' }` |
| Changes sent by a screen | Only accepted from the app's own pages, which `src/server/index.ts` already checks for every address |
| Test data of a feature | `test-data/cases/NAME.ts`, added to the list in `test-data/cases/index.ts`. See [how](test-data/README.md) |

## Building in parallel

One session is the coordinator. It gives each helper one feature. The full process is in the [plan](docs/plan.md#building-in-parallel).

**Helpers:**

- Work in your own copy of the repository, on the branch `feature/0.N-name`, started from the latest `main`. Run `npm ci` first.
- Build only what the spec says. In files that every feature changes, such as `src/server/index.ts` and `src/web/App.tsx`, add your own lines and leave the rest.
- Run browser tests with the port the coordinator gave you: `E2E_PORT=8801 npm run e2e`.
- Commit to your branch. The coordinator reviews it, pushes it and opens the pull request.
- Do not change the feature index, the plan or the decisions. Report what should change.
- Never merge, deploy, start workflows, change `infra/` or contact Cloudflare.

**Stop and ask the coordinator** if you need a table, a shared type or a package that the spec does not name, a change in another feature's code, or if the spec is unclear or wrong. Do not work around it: another helper may be solving the same problem differently.