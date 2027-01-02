# TusDineros: agreed direction and roadmap

## Context

The project started from a broad brief covering investments and personal finance. This plan settles the architecture, data model and roadmap, and records what is still open.

Status: early development. Each feature is built only after the owner approves its spec.

## Decisions made together

| Topic | Decision |
|---|---|
| Audience | Small invited group; every record has an owner |
| First version | Investments, including the cash accounts they need |
| Stack | TypeScript everywhere, React frontend |
| Data model | One event with several entries |
| Tax | FIFO cost basis and traspasos handled correctly; no tax reports |
| Privacy | Sensitive text fields encrypted by the app |
| First importers | Trade Republic, then MyInvestor |
| Repository | Public from the start, with nothing specific to one deployment |
| License | [Noncommercial](decisions/0021-noncommercial-license.md) |
| Budget | Strictly free, apart from the domain |
| Environments | DEV, UAT, PROD, each deployed by hand |
| Infrastructure | OpenTofu from the start, Wrangler for the app |
| Languages | [Spanish and English](decisions/0026-two-languages-and-own-components.md), chosen by the user |
| Working method | Claude builds, the owner directs; architecture decided together |
| Parallel work | [Up to three features at once](decisions/0025-parallel-work-in-number-order.md), merged in number order |

## Architecture

- **One Worker** serves the React site and the API. No Pages, no microservices.
- **Financial calculations** live in a separate module with no Cloudflare dependency. They run mainly in the browser, which avoids the 10 ms CPU limit and limits lock-in.
- **File parsing** happens in the browser. The original file is never uploaded.
- **Login:** Cloudflare Access. The app also verifies the Access token and filters every query by owner. Public `workers.dev` and preview addresses are disabled so nobody can bypass Access.
- **Encryption:** names, notes and account identifiers are encrypted with a key held outside the database. Amounts, dates and assets stay readable. This protects a leaked copy; it does not hide data from the operator.
- **Prices:** fetched once a day, stored and shared by all users. Manual prices always work as a fallback.
- **Proposed libraries:** Vite, Hono (API), Drizzle (database), Zod (validation), Tailwind, Recharts, Vitest and Playwright (tests).

```
src/domain    financial rules, no Cloudflare code
src/server    API and scheduled jobs
src/web       React app
migrations    numbered SQL files
infra         OpenTofu
docs          plan, data model, features, decisions
```

## Data model

| Table | Purpose |
|---|---|
| `users` | Identity from Access, base currency (EUR) |
| `institutions`, `accounts` | Brokers and banks; several accounts each |
| `instruments` | ISIN, type (ETF, fund, bond...) and asset class (fixed or variable income) as **separate** fields |
| `events` | Type, date, status (planned, confirmed, cancelled), source |
| `entries` | Account, asset or currency, signed amount, role (trade, fee, tax, income) |
| `prices`, `fx_rates` | Daily closes and exchange rates |
| `imports` | Batch record, for duplicate detection and undo |
| `schedules` | Recurring investments |

Rules:
- Holdings and gains are always calculated from confirmed events, never edited.
- Amounts are exact decimals stored as text, never floating-point numbers.
- A traspaso carries the original cost and purchase dates to the new fund.
- Incomplete history starts with an opening-balance event holding units, cost and date.
- Scheduled investments stay planned until confirmed. A matching import proposes to confirm them, not duplicate them.
- Performance shows both time-weighted and money-weighted return. Benchmarks simulate the same amounts on the same dates.

## Environments and delivery

| Environment | Receives | Data |
|---|---|---|
| DEV | A pull request whose checks passed, when the owner deploys it | Generated, reset freely |
| UAT | A released version, when the owner deploys it | Generated, kept between releases |
| PROD | The exact commit tested in UAT, when the owner approves | Real |
| Demo (phase 7) | Same commit as PROD, read-only, no login | Invented |

- All three share one Cloudflare account. See [decision 0016](decisions/0016-one-cloudflare-account.md).
- Each environment has its own database, encryption key and secrets. Real data never leaves PROD except in encrypted backups.
- Checks on every pull request: unit and end-to-end tests, types, linting, secret scan, dependency scan, OpenTofu format, validation and rule tests. Infrastructure is planned and applied by hand from a private repository. `main` rejects direct pushes.
- **Database changes** run before the new code. Before PROD, the pipeline records a restore point. Columns are added first and removed in a later release, so the previous code version still works.
- **Ownership split:** OpenTofu manages Access and the databases. Existing DNS and email routing are imported later. Wrangler manages the Worker, its settings and migrations. Nothing is managed by both.
- **Settings:** names, domains and invited emails live in each deployer's private repository, never in this one. See [decision 0020](decisions/0020-deploy-from-a-private-repository.md).

## Testing

| Level | What it checks | When GitHub Actions runs it |
|---|---|---|
| Unit and component | Financial rules, API and screens in isolation | Every pull request, before deploying |
| End-to-end (Playwright) | A real browser uses the app as a person would | Every pull request, against a temporary copy, required to merge. Again on DEV when deployed there |
| Smoke | The release is running and protected | After each UAT and PROD deployment |

- End-to-end tests start with feature 0.4. See [decision 0022](decisions/0022-deployments-started-by-hand.md).
- Automated tests create and reset only their own test users, so manual testing in DEV is not wiped.
- PROD checks only read. Nothing is ever written there.
- Every spec lists its automated tests. They are added or updated in the same pull request as the feature.

## Test data (DEV and UAT)

Real data is never used or copied. One generator combines:
- **A fixed catalogue of cases that must always exist:** partial and full FIFO sales, purchase with fee, traspaso (full, partial, chained), split, dividend with tax withheld, foreign currency, crypto fractions, incomplete history, planned, confirmed and cancelled schedules, missing or stale price, matured deposit, empty account, long names and special characters.
- **Random portfolios** with invented assets, prices and users. The seed is recorded, so every failure can be reproduced.
- **Invented import files** in each broker's structure, including duplicates, missing columns and malformed rows.

Rules:
- DEV and UAT are filled with one fixed seed during each deployment, which adds only what is missing. UAT keeps its data between releases so migrations run against existing data. Both are reset only on request. Automated tests try many other seeds.
- One complete fill writes at most 20,000 rows, because the free plan allows 100,000 per day for all environments together.
- Automated tests also check general rules on random data, such as "units never go negative" and "a traspaso never changes total cost".
- A few well-known public assets check the real price source; everything else uses invented prices and spends no quota.
- The generator refuses to run against PROD.
- Every bug found in PROD becomes a new invented case in the catalogue.

## Backups (PROD)

| Layer | Protects against | How | Kept |
|---|---|---|---|
| D1 Time Travel | Bad release, mistaken deletion | Automatic in Cloudflare; restore point noted before each release | 7 days (free plan) |
| Nightly export | Loss of the database or Cloudflare account | GitHub Actions to a private Backblaze B2 bucket | 7 daily, 4 weekly, 12 monthly |

Nightly job: export with Wrangler, load into a temporary SQLite database, check integrity and row counts, encrypt with `age`, upload, record success.

- GitHub holds only the public (encrypting) key. The owner holds the private key.
- The app's field-encryption key is needed too. Both keys go in the owner's password manager plus one offline copy.
- Backups are never stored as GitHub artifacts, and logs never print data, because the repository is public.
- The app warns when the last successful backup is over two days old, since GitHub disables scheduled jobs in public repositories after 60 days without activity.
- **Restore drill:** before real data is allowed, then every three months. Restore into a temporary database and compare holdings with PROD, then delete it.

## Roadmap

| Phase | Result | Done when |
|---|---|---|
| 0. Research | Real fund ISINs tested against price sources; real export formats inspected | Every ISIN has a source or is marked manual |
| 1. Foundations | Empty app with login in DEV, UAT and PROD | A change travels through all three; an uninvited user is refused |
| 2. Transactions | Test data generator, accounts, manual entry, holdings, export and deletion, backups, base design system | Every catalogue case that applies so far passes; a backup has been restored; **real data allowed from here** |
| 3. Prices | Daily prices, exchange rates, manual prices, current value | Portfolio value matches the broker within an agreed tolerance |
| 4. Imports | Trade Republic, then MyInvestor, with preview and undo | Importing twice adds nothing; holdings match the broker |
| 5. Performance | Returns, benchmark comparison, dashboards by broker, type and class | Results match independently calculated examples |
| 6. Other assets and schedules | Crypto, metals, bonds, deposits, savings, recurring investments | Each type has one complete tested example |
| 7. Public release | Public demo, security review, portfolio documentation | A visitor can explore the demo without logging in |
| 8. Personal finance | Bank accounts, categories, income, expenses, bills, goals, loans, bank import, net worth | Net worth matches a calculation by hand |
| 9. More imports | Generic CSV, DEGIRO, Interactive Brokers, Openbank, Revolut, email notifications | Holdings match each platform |

Grocery details come last in phase 8, because bank files contain only the total.

## How features are structured

A feature is one thing the owner can see and test. It includes everything it needs: migration, rules, API, screen, tests and new generator cases. One feature = one spec, one GitHub issue, one branch, one pull request. If it needs more, or cannot be tested in a few steps, it is split.

| Step | Who | Result |
|---|---|---|
| Define | Both | Draft spec, discussed |
| Approve | Owner | No code before this |
| Build | Claude | Pull request with green checks |
| Try in DEV | Owner | The steps marked for the owner pass |
| Retest in UAT | Owner | The short check after the release passes on existing data |
| Release | Owner | PROD approved, issue closed |

**Spec template** (`docs/features/0.11-record-purchase.md`): goal; included; not included; rules with worked examples; data changes; acceptance criteria; automated tests; how to test it; open questions.

**How to test it** lists every action of the feature, what should appear and who checks it: the automatic tests on DEV or on the pull request, the deployment, Claude or the owner. It is part of what the owner approves, and is corrected while building until every step matches the app. See the [template](features/_template.md).

**Tracking:** the spec file holds the content. The GitHub issue only holds status and a link. Each phase is a milestone.

**Code:** each feature has its own folder under `src/web/features` and `src/server/features`. Financial rules stay shared in `src/domain`.

**Done means:** acceptance criteria met, unit and end-to-end tests written or updated and passing, generator cases added, docs updated, running in PROD.

Every piece of work has a spec, listed in the [feature index](features/README.md). Phases 0 to 7 have drafts and later work has outlines. Each spec is reviewed again before it is built.

### Building in parallel

Features that do not need each other are built together, three at most. This is one round. The rounds are in the [feature index](features/README.md#build-order), and the reasons in [decision 0025](decisions/0025-parallel-work-in-number-order.md).

| Step | Who |
|---|---|
| 1. Write all specs of the round together, and compare their tables, API addresses and shared files | Coordinator |
| 2. Approve the specs by merging their pull request | Owner |
| 3. Build each feature in its own copy of the repository, with its tests | Helpers |
| 4. Review each result against its spec | Coordinator |
| 5. Update the lowest number with `main`, run all checks and deploy it to DEV | Coordinator |
| 6. Try it in DEV and merge it | Owner |
| 7. Repeat steps 5 and 6 for the next number, then mark the round as released in one pull request | Both |

- If two features of a round need the same new thing, the lower number builds it and the other moves to a later round.
- The coordinator gives out migration numbers, decision numbers and test ports before the building starts.
- DEV holds one pull request at a time, in number order.
- Rules for helpers are in [CLAUDE.md](../CLAUDE.md).

## Versions

All planned work is `0.x`. Every commit on `main` gets a tag and a GitHub release automatically:

| Commit title | Changes | Example |
|---|---|---|
| Contains the word `feature` | Middle number | `v0.4.1` → `v0.5.0` |
| Starts with `fix` or `chore` | Patch number | `v0.4.1` → `v0.4.2` |
| Anything else, such as `docs` | Patch number | `v0.4.1` → `v0.4.2` |

Pull requests are squashed into one commit, so one feature creates one version. `v1.0.0` is created by hand, when the owner decides the app is ready.

## Open points

1. **Fund prices** are the largest risk. No clearly suitable free source found yet for index funds domiciled in Ireland or Luxembourg.
2. **MyInvestor export format:** guides disagree on CSV or Excel.
3. **OpenTofu state** can contain secrets. It is encrypted and kept in a private Cloudflare R2 bucket ([decision 0018](decisions/0018-state-in-r2.md)).
4. **Backblaze details** to confirm at sign-up: no card needed, current free allowance, and whether the upload key can be stopped from deleting old backups.

**Needed from the owner for phase 0:** the ISINs held, and one export each from Trade Republic and MyInvestor. Keep them outside the repository. Test files will be invented, using only the same structure.

## Verification

Planning documents:
- The owner checks the worked examples by hand: purchase with fee, partial sale under FIFO, dividend with tax withheld, purchase in USD, traspaso.
- No personal data, email address or secret appears in any file.

Later phases:
- Approved examples become automated tests.
- Tests prove that one user cannot read another's data.
- Holdings are compared with the broker's own screen before each phase is accepted.