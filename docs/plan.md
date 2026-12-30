# TusDineros: agreed direction and roadmap

## Context

The repository holds only `Initial Plan Refined v1.md`, a broad draft covering investments and personal finance. Its immediate objective is to settle the architecture, data model and roadmap before any application code. This plan records what we decided and what is still open.

Status: planning. No application code exists yet. Each phase starts only when Mario approves it.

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
| Repository | Public from the start |
| Budget | Strictly free, apart from the domain |
| Environments | DEV, UAT, PROD, with PROD released manually |
| Infrastructure | OpenTofu from the start, Wrangler for the app |
| Working method | Claude builds, Mario directs; architecture decided together |

## Architecture

- **One Worker** serves the React site and the API. No Pages, no microservices.
- **Financial calculations** live in a separate module with no Cloudflare dependency. They run mainly in the browser, which avoids the 10 ms CPU limit and limits lock-in.
- **File parsing** happens in the browser. The original file is never uploaded.
- **Login:** Cloudflare Access. The app also verifies the Access token and filters every query by owner. Public `workers.dev` and preview addresses are disabled so nobody can bypass Access.
- **Encryption:** names, notes and account identifiers are encrypted with a key held outside the database. Amounts, dates and assets stay readable. This protects a leaked copy; it does not hide data from the operator.
- **Prices:** fetched once a day, stored and shared by all users. Manual prices always work as a fallback.
- **Proposed libraries:** Vite, Hono (API), Drizzle (database), Zod (validation), Tailwind with shadcn/ui, Recharts, Vitest and Playwright (tests).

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
| DEV | The pull request branch, once checks pass | Generated, reset freely |
| UAT | Every merge to `main`, automatically | Generated, kept between releases |
| PROD | The exact commit tested in UAT, when Mario approves | Real |
| Demo (phase 7) | Same commit as PROD, read-only, no login | Invented |

- All three share one Cloudflare account. See [decision 0016](decisions/0016-one-cloudflare-account.md).
- Each environment has its own database, encryption key and secrets. Real data never leaves PROD except in encrypted backups.
- Checks on every pull request: tests, types, linting, secret scan, dependency scan, OpenTofu format and validation. The OpenTofu plan runs on `main` and waits for approval. `main` rejects direct pushes.
- **Database changes** run before the new code. Before PROD, the pipeline records a restore point. Columns are added first and removed in a later release, so the previous code version still works.
- **Ownership split:** OpenTofu manages Access and the databases. Existing DNS and email routing are imported later. Wrangler manages the Worker, its settings and migrations. Nothing is managed by both.
- **Public repository risk:** invited users' email addresses are OpenTofu input. They stay in secrets, never in files, and plan output must not print them.

## Testing

| Level | What it checks | When GitHub Actions runs it |
|---|---|---|
| Unit and component | Financial rules, API and screens in isolation | Every pull request, before deploying |
| End-to-end (Playwright) | A real browser uses the app as a person would | Every pull request, against DEV. Required to merge |
| Smoke | The release is running and protected | After each UAT and PROD deployment |

- DEV tests start with feature 0.4, when DEV exists.
- Automated tests create and reset only their own test users, so manual testing in DEV is not wiped.
- PROD checks only read. Nothing is ever written there.
- Every spec lists its automated tests. They are added or updated in the same pull request as the feature.

## Test data (DEV and UAT)

Real data is never used or copied. One generator combines:
- **A fixed catalogue of cases that must always exist:** partial and full FIFO sales, purchase with fee, traspaso (full, partial, chained), split, dividend with tax withheld, foreign currency, crypto fractions, incomplete history, planned, confirmed and cancelled schedules, missing or stale price, matured deposit, empty account, long names and special characters.
- **Random portfolios** with invented assets, prices and users. The seed is recorded, so every failure can be reproduced.
- **Invented import files** in each broker's structure, including duplicates, missing columns and malformed rows.

Rules:
- DEV can be reset at any time with a new seed. UAT keeps its data between releases so migrations run against existing data; it is reset only on request.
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

- GitHub holds only the public (encrypting) key. Mario holds the private key.
- The app's field-encryption key is needed too. Both keys go in Mario's password manager plus one offline copy.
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

A feature is one thing Mario can see and test. It includes everything it needs: migration, rules, API, screen, tests and new generator cases. One feature = one spec, one GitHub issue, one branch, one pull request. If it needs more, or cannot be tested in a few steps, it is split.

| Step | Who | Result |
|---|---|---|
| Define | Both | Draft spec, discussed |
| Approve | Mario | No code before this |
| Build | Claude | Pull request with green checks |
| Try in DEV | Mario | Test steps pass |
| Retest in UAT | Mario | Same steps pass on existing data |
| Release | Mario | PROD approved, issue closed |

**Spec template** (`docs/features/0.10-record-purchase.md`): goal; included; not included; rules with worked examples; data changes; acceptance criteria; automated tests; test steps for Mario; open questions.

**Tracking:** the spec file holds the content. The GitHub issue only holds status and a link. Each phase is a milestone.

**Code:** each feature has its own folder under `src/web/features` and `src/server/features`. Financial rules stay shared in `src/domain`.

**Done means:** acceptance criteria met, unit and end-to-end tests written or updated and passing, generator cases added, docs updated, running in PROD.

Every piece of work has a spec, listed in the [feature index](features/README.md). Phases 0 to 7 have drafts and later work has outlines. Each spec is reviewed again before it is built.

## Versions

All planned work is `0.x`. Every commit on `main` gets a tag and a GitHub release automatically:

| Commit title | Changes | Example |
|---|---|---|
| Contains the word `feature` | Middle number | `v0.4.1` → `v0.5.0` |
| Starts with `fix` or `chore` | Patch number | `v0.4.1` → `v0.4.2` |
| Anything else, such as `docs` | Patch number | `v0.4.1` → `v0.4.2` |

Pull requests are squashed into one commit, so one feature creates one version. `v1.0.0` is created by hand, when Mario decides the app is ready.

## Open points

1. **Fund prices** are the largest risk. No clearly suitable free source found yet for index funds domiciled in Ireland or Luxembourg.
2. **MyInvestor export format:** guides disagree on CSV or Excel.
3. **OpenTofu state** can contain secrets. It is encrypted and kept in a private Cloudflare R2 bucket ([decision 0018](decisions/0018-state-in-r2.md)).
4. **Backblaze details** to confirm at sign-up: no card needed, current free allowance, and whether the upload key can be stopped from deleting old backups.
5. **Interface language.** Default: English, with texts kept in translation files so Spanish can follow.

**Needed from Mario for phase 0:** the ISINs held, and one export each from Trade Republic and MyInvestor. Keep them outside the repository. Test files will be invented, using only the same structure.

## Verification

Planning documents:
- Every section of the original draft is covered in the plan, or listed as postponed with a reason.
- Mario checks the worked examples by hand: purchase with fee, partial sale under FIFO, dividend with tax withheld, purchase in USD, traspaso.
- No personal data, email address or secret appears in any file.

Later phases:
- Approved examples become automated tests.
- Tests prove that one user cannot read another's data.
- Holdings are compared with the broker's own screen before each phase is accepted.

## Coverage of the original draft

| Draft section | Where it is handled |
|---|---|
| 2 Infrastructure | Architecture; Environments and delivery |
| 3.1 Investment import | Phase 2 (manual), phase 4 (files) |
| 3.2 Prices | Phase 3. Changed: daily prices are stored |
| 3.3 Benchmarks | Phase 5. The app informs; it does not recommend buying or selling |
| 3.4 Automatic investments | Phase 6. Changed: always confirmed, never registered silently |
| 3.5 Investment types | ETFs, stocks and funds in phase 2; the rest in phase 6 |
| 3.6 Views | Phase 5: by broker, asset class, instrument type and overall |
| 4.1 to 4.5 Income and expenses | Phase 8. Investment dividends and interest are in phase 2 |
| 4.6 Accounts and cash | Investment cash accounts in phase 2; everyday banking and savings goals in phase 8 |
| 4.7 Loans | Phase 8. The data model already allows for them |
| 5 Email | Existing setup kept. Brevo in phase 9, because Access handles login emails |
| 6 Data entry | Manual in phase 2, files in phase 4, scheduled in phase 6 |
| 7 Architecture, database, roadmap, design | This plan, `data-model.md` and `features/` |
| 8 Priorities | Reflected in `decisions/` |