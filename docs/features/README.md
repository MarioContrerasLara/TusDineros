# Features

A feature is one thing that can be seen and tested. Each has one spec, one GitHub issue, one branch and one pull request. No code is written until its spec is approved. The full process is in the [plan](../plan.md#how-features-are-structured).

**Numbers are planned versions.** Merging feature 0.9 creates version `v0.9.0`, and later fixes create `v0.9.1`, `v0.9.2` and so on. If the build order changes, features not yet built are renumbered. See [decision 0012](../decisions/0012-automatic-versions.md).

**Numbers follow the [build order](#build-order), not the phases.** A phase is a goal, and it is complete when all its features are released.

- **Draft:** complete enough to discuss. Open questions must be answered before approval.
- **Outline:** the main idea only. It will be expanded when its phase approaches.

Every spec is reviewed again before it is built, because earlier features will teach us something. That review also adds its **automated tests** section, if it has none, and writes **how to test it**, step by step. To start a new one, copy the [template](_template.md).

## Build order

Features in the same round are built together, then merged in number order. A round starts when the previous one is merged. See [building in parallel](../plan.md#building-in-parallel).

| Round | Features |
|---|---|
| 1 | 0.6 Base design, 0.7 Test data generator |
| 2 | 0.8 Accounts |
| 3 | 0.9 Cash movements, 0.10 Backups |
| 4 | 0.11 Purchase |
| 5 | 0.12 Sale, 0.13 Income, fees and taxes, 0.14 Scheduled investments |
| 6 | 0.15 Traspasos, 0.16 Opening balances and splits, 0.17 Daily prices |
| 7 | 0.18 Edit and delete, 0.19 Exchange rates, 0.20 Manual prices |
| 8 | 0.21 Export and delete my data, 0.22 Current value, 0.23 Trade Republic |
| 9 | 0.24 Duplicates and undo, 0.25 Value over time, 0.26 Bonds |
| 10 | 0.27 MyInvestor, 0.28 Returns, 0.29 Cryptocurrencies |
| 11 | 0.30 Benchmark, 0.31 Precious metals, 0.32 Match schedules |
| 12 | 0.33 Overall dashboard |
| 13 | 0.34 Views |
| 14 | 0.35 Savings and deposits |

Later rounds are planned when they get closer.

## Phase 0: Research

Research produces documents, not app functions, so it has no version of its own.

| Feature | Depends on | Status |
|---|---|---|
| [R1 Check price sources for real assets](R1-price-sources.md) | none | Draft |
| [R2 Check real broker export formats](R2-export-formats.md) | none | Draft |

## Phase 1: Foundations

| Feature | Depends on | Status |
|---|---|---|
| [0.1 Project skeleton and pull request checks](0.1-project-skeleton.md) | none | Released |
| [0.2 Infrastructure with OpenTofu](0.2-infrastructure.md) | 0.1 | Released |
| [0.3 A public repository anyone can deploy](0.3-deploy-your-own.md) | 0.2 | Released |
| [0.4 Delivery to DEV, UAT and PROD](0.4-delivery.md) | 0.3 | Released |
| [0.5 Login and user identity](0.5-login.md) | 0.4 | Released |

## Phase 2: Transactions

| Feature | Depends on | Status |
|---|---|---|
| [0.6 Base design and navigation](0.6-base-design.md) | 0.5 | Released |
| [0.7 Test data generator](0.7-test-data-generator.md) | 0.4 | Released |
| [0.8 Institutions and accounts](0.8-institutions-accounts.md) | 0.6, 0.7 | Released |
| [0.9 Cash deposits, withdrawals and transfers](0.9-cash-movements.md) | 0.8 | Draft |
| [0.10 Backups and restore drill](0.10-backups-restore.md) | 0.4 | Draft |
| [0.11 Record a purchase and see holdings](0.11-record-purchase.md) | 0.9 | Draft |
| [0.12 Record a sale with FIFO gain](0.12-record-sale.md) | 0.11 | Draft |
| [0.13 Dividends, interest, fees and taxes](0.13-income-fees-taxes.md) | 0.11 | Draft |
| [0.15 Fund traspasos](0.15-traspasos.md) | 0.12 | Draft |
| [0.16 Opening balances and splits](0.16-opening-balances-splits.md) | 0.12 | Draft |
| [0.18 Edit and delete events](0.18-edit-delete-events.md) | 0.11, 0.12, 0.13, 0.15, 0.16 | Draft |
| [0.21 Export and delete my data](0.21-export-delete-data.md) | 0.18 | Draft |

## Phase 3: Prices

| Feature | Depends on | Status |
|---|---|---|
| [0.17 Daily prices](0.17-daily-prices.md) | R1, 0.11 | Draft |
| [0.19 Exchange rates](0.19-exchange-rates.md) | 0.17 | Draft |
| [0.20 Manual prices](0.20-manual-prices.md) | 0.17 | Draft |
| [0.22 Current value and unrealised gain](0.22-current-value.md) | 0.17, 0.19, 0.20 | Draft |

## Phase 4: Imports

| Feature | Depends on | Status |
|---|---|---|
| [0.23 Import from Trade Republic](0.23-import-trade-republic.md) | R2, 0.18 | Draft |
| [0.24 Duplicate detection and import undo](0.24-import-duplicates-undo.md) | 0.23 | Draft |
| [0.27 Import from MyInvestor](0.27-import-myinvestor.md) | 0.24, 0.15 | Draft |

## Phase 5: Performance

| Feature | Depends on | Status |
|---|---|---|
| [0.25 Portfolio value over time](0.25-value-over-time.md) | 0.22 | Draft |
| [0.28 Time-weighted and money-weighted return](0.28-returns.md) | 0.25 | Draft |
| [0.30 Benchmark comparison](0.30-benchmark-comparison.md) | 0.28 | Draft |
| [0.33 Overall investment dashboard](0.33-overall-dashboard.md) | 0.30 | Draft |
| [0.34 Views by broker, class and type](0.34-portfolio-views.md) | 0.33 | Draft |

## Phase 6: Other assets and schedules

| Feature | Depends on | Status |
|---|---|---|
| [0.14 Scheduled investments](0.14-scheduled-investments.md) | 0.11 | Draft |
| [0.26 Bonds](0.26-bonds.md) | 0.13, 0.20 | Draft |
| [0.29 Cryptocurrencies](0.29-crypto.md) | 0.12, 0.17 | Draft |
| [0.31 Precious metals](0.31-precious-metals.md) | 0.20 | Draft |
| [0.32 Match scheduled investments with imports](0.32-match-schedules-imports.md) | 0.24, 0.14 | Draft |
| [0.35 Savings accounts and term deposits](0.35-savings-deposits.md) | 0.13, 0.34 | Draft |

## Phase 7: Public release

| Feature | Depends on | Status |
|---|---|---|
| [0.36 Public demo](0.36-public-demo.md) | 0.34, 0.32 | Draft |
| [0.37 Security review](0.37-security-review.md) | 0.36 | Draft |
| [0.38 Portfolio documentation and public release](0.38-public-release.md) | 0.37 | Draft |

## Phase 8: Personal finance

| Feature | Depends on | Status |
|---|---|---|
| [0.39 Everyday bank accounts](0.39-bank-accounts.md) | 0.9 | Outline |
| [0.40 Categories and subcategories](0.40-categories.md) | 0.39 | Outline |
| [0.41 Income](0.41-income.md) | 0.40 | Outline |
| [0.42 Expenses](0.42-expenses.md) | 0.40 | Outline |
| [0.43 Recurring bills and subscriptions](0.43-recurring-bills.md) | 0.14, 0.42 | Outline |
| [0.44 Money set aside for goals](0.44-savings-goals.md) | 0.39 | Outline |
| [0.45 Loans and mortgages](0.45-loans-mortgages.md) | 0.42 | Outline |
| [0.46 Bank file import](0.46-bank-import.md) | 0.24, 0.42 | Outline |
| [0.47 Net worth and personal finance dashboard](0.47-net-worth.md) | 0.33, 0.45 | Outline |
| [0.48 Grocery details](0.48-grocery-details.md) | 0.42 | Outline |

## Phase 9: More imports and notifications

| Feature | Depends on | Status |
|---|---|---|
| [0.49 Generic CSV import](0.49-generic-csv-import.md) | 0.24 | Outline |
| [0.50 Import from DEGIRO](0.50-import-degiro.md) | 0.24 | Outline |
| [0.51 Import from Interactive Brokers](0.51-import-interactive-brokers.md) | 0.24, 0.19 | Outline |
| [0.52 Import from Openbank](0.52-import-openbank.md) | 0.27 | Outline |
| [0.53 Import from Revolut](0.53-import-revolut.md) | 0.24, 0.29 | Outline |
| [0.54 Email notifications](0.54-email-notifications.md) | 0.10, 0.14 | Outline |