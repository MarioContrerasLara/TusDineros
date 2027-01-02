# Test data

Invented data that covers the difficult cases. It fills DEV, UAT, the temporary copy of each pull request, and your local copy with `npm run test-data`. Never PROD.

| File | What it does |
|---|---|
| `cases/` | The cases, one file per feature |
| `cases/index.ts` | The list of those files |
| `random.ts` | IDs, numbers and dates that look random but are always the same |
| `sql.ts`, `generate.ts` | Write everything to one SQL file |

`scripts/test-data.mjs` then loads that file. The two are separate because the generator never receives access to a database: see [decision 0020](../docs/decisions/0020-deploy-from-a-private-repository.md).

## Adding a case

1. Create `cases/NAME.ts` for your feature, or add to it. `cases/users.ts` is an example. A case can have rows in several tables.
2. Add the file to the list in `cases/index.ts`, after the features whose records it points to.
3. Give the user `main` every new case. Leave `empty` with nothing.
4. Run `npm test`. It tries 51 seeds on the real tables, and fails if a complete fill writes 20,000 rows or more. Each index of a table counts as one more row.

## Rules

- Give each case a name that no other case has. Use it for the ID, `idOf(seed, name)`, and for the random numbers, `randomFor(seed, name)`. If one case needs several records, give each its own name, such as `main/account-1`.
- Never use `Math.random` or the current date. The data would be different every time.
- Write a text that the app encrypts as `{ encrypt: 'text' }`, in a row that has an `id`. `scripts/test-data.mjs` encrypts it with the key of the environment. `cases/accounts.ts` is an example.
- All addresses end in `example.com`, and nothing comes from a real person.
- Changing a case does not change records that already exist. DEV and UAT then need **Start again**.

## Starting again locally

```bash
node scripts/test-data.mjs empty --config wrangler.jsonc --local
npm run test-data
```