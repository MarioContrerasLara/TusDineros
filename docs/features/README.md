# Features

A feature is one thing that can be seen and tested. Each has one spec, one GitHub issue, one branch and one pull request. No code is written until its spec is approved. The full process is in the [plan](../plan.md#how-features-are-structured).

**Numbers are planned versions.** Merging feature 0.9 creates version `v0.9.0`, and later fixes create `v0.9.1`, `v0.9.2` and so on. If the build order changes, features not yet built are renumbered. See [decision 0012](../decisions/0012-automatic-versions.md).

- **Draft:** complete enough to discuss. Open questions must be answered before approval.
- **Outline:** the main idea only. It will be expanded when its phase approaches.

Every spec is reviewed again before it is built, because earlier features will teach us something. That review also adds its **automated tests** section, if it has none. To start a new one, copy the [template](_template.md).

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
| [0.2 Infrastructure with OpenTofu](0.2-infrastructure.md) | 0.1 | Building |
| [0.3 Delivery to DEV, UAT and PROD](0.3-delivery.md) | 0.2 | Draft |
| [0.4 Login and user identity](0.4-login.md) | 0.3 | Draft |

## Phase 2: Transactions

| Feature | Depends on | Status |
|---|---|---|
| [0.5 Base design and navigation](0.5-base-design.md) | 0.4 | Draft |
| [0.6 Test data generator](0.6-test-data-generator.md) | 0.3 | Draft |
| [0.7 Institutions and accounts](0.7-institutions-accounts.md) | 0.5, 0.6 | Draft |
| [0.8 Cash deposits, withdrawals and transfers](0.8-cash-movements.md) | 0.7 | Draft |
| [0.9 Record a purchase and see holdings](0.9-record-purchase.md) | 0.8 | Draft |
| [0.10 Record a sale with FIFO gain](0.10-record-sale.md) | 0.9 | Draft |
| [0.11 Dividends, interest, fees and taxes](0.11-income-fees-taxes.md) | 0.9 | Draft |
| [0.12 Fund traspasos](0.12-traspasos.md) | 0.10 | Draft |
| [0.13 Opening balances and splits](0.13-opening-balances-splits.md) | 0.10 | Draft |
| [0.14 Edit and delete events](0.14-edit-delete-events.md) | 0.9 to 0.13 | Draft |
| [0.15 Export and delete my data](0.15-export-delete-data.md) | 0.14 | Draft |
| [0.16 Backups and restore drill](0.16-backups-restore.md) | 0.3 | Draft |

## Phase 3: Prices

| Feature | Depends on | Status |
|---|---|---|
| [0.17 Daily prices](0.17-daily-prices.md) | R1, 0.9 | Draft |
| [0.18 Exchange rates](0.18-exchange-rates.md) | 0.17 | Draft |
| [0.19 Manual prices](0.19-manual-prices.md) | 0.17 | Draft |
| [0.20 Current value and unrealised gain](0.20-current-value.md) | 0.17, 0.18, 0.19 | Draft |

## Phase 4: Imports

| Feature | Depends on | Status |
|---|---|---|
| [0.21 Import from Trade Republic](0.21-import-trade-republic.md) | R2, 0.14 | Draft |
| [0.22 Duplicate detection and import undo](0.22-import-duplicates-undo.md) | 0.21 | Draft |
| [0.23 Import from MyInvestor](0.23-import-myinvestor.md) | 0.22, 0.12 | Draft |

## Phase 5: Performance

| Feature | Depends on | Status |
|---|---|---|
| [0.24 Portfolio value over time](0.24-value-over-time.md) | 0.20 | Draft |
| [0.25 Time-weighted and money-weighted return](0.25-returns.md) | 0.24 | Draft |
| [0.26 Benchmark comparison](0.26-benchmark-comparison.md) | 0.25 | Draft |
| [0.27 Overall investment dashboard](0.27-overall-dashboard.md) | 0.26 | Draft |
| [0.28 Views by broker, class and type](0.28-portfolio-views.md) | 0.27 | Draft |

## Phase 6: Other assets and schedules

| Feature | Depends on | Status |
|---|---|---|
| [0.29 Savings accounts and term deposits](0.29-savings-deposits.md) | 0.11, 0.28 | Draft |
| [0.30 Bonds](0.30-bonds.md) | 0.11, 0.19 | Draft |
| [0.31 Cryptocurrencies](0.31-crypto.md) | 0.10, 0.17 | Draft |
| [0.32 Precious metals](0.32-precious-metals.md) | 0.19 | Draft |
| [0.33 Scheduled investments](0.33-scheduled-investments.md) | 0.9 | Draft |
| [0.34 Match scheduled investments with imports](0.34-match-schedules-imports.md) | 0.22, 0.33 | Draft |

## Phase 7: Public release

| Feature | Depends on | Status |
|---|---|---|
| [0.35 Public demo](0.35-public-demo.md) | 0.28, 0.34 | Draft |
| [0.36 Security review](0.36-security-review.md) | 0.35 | Draft |
| [0.37 Portfolio documentation and public release](0.37-public-release.md) | 0.36 | Draft |

## Phase 8: Personal finance

| Feature | Depends on | Status |
|---|---|---|
| [0.38 Everyday bank accounts](0.38-bank-accounts.md) | 0.8 | Outline |
| [0.39 Categories and subcategories](0.39-categories.md) | 0.38 | Outline |
| [0.40 Income](0.40-income.md) | 0.39 | Outline |
| [0.41 Expenses](0.41-expenses.md) | 0.39 | Outline |
| [0.42 Recurring bills and subscriptions](0.42-recurring-bills.md) | 0.33, 0.41 | Outline |
| [0.43 Money set aside for goals](0.43-savings-goals.md) | 0.38 | Outline |
| [0.44 Loans and mortgages](0.44-loans-mortgages.md) | 0.41 | Outline |
| [0.45 Bank file import](0.45-bank-import.md) | 0.22, 0.41 | Outline |
| [0.46 Net worth and personal finance dashboard](0.46-net-worth.md) | 0.27, 0.44 | Outline |
| [0.47 Grocery details](0.47-grocery-details.md) | 0.41 | Outline |

## Phase 9: More imports and notifications

| Feature | Depends on | Status |
|---|---|---|
| [0.48 Generic CSV import](0.48-generic-csv-import.md) | 0.22 | Outline |
| [0.49 Import from DEGIRO](0.49-import-degiro.md) | 0.22 | Outline |
| [0.50 Import from Interactive Brokers](0.50-import-interactive-brokers.md) | 0.22, 0.18 | Outline |
| [0.51 Import from Openbank](0.51-import-openbank.md) | 0.23 | Outline |
| [0.52 Import from Revolut](0.52-import-revolut.md) | 0.22, 0.31 | Outline |
| [0.53 Email notifications](0.53-email-notifications.md) | 0.16, 0.33 | Outline |
