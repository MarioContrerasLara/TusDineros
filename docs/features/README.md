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
| [0.2 Infrastructure with OpenTofu](0.2-infrastructure.md) | 0.1 | Released |
| [0.3 A public repository anyone can deploy](0.3-deploy-your-own.md) | 0.2 | Released |
| [0.4 Delivery to DEV, UAT and PROD](0.4-delivery.md) | 0.3 | Released |
| [0.5 Login and user identity](0.5-login.md) | 0.4 | Building |

## Phase 2: Transactions

| Feature | Depends on | Status |
|---|---|---|
| [0.6 Base design and navigation](0.6-base-design.md) | 0.5 | Draft |
| [0.7 Test data generator](0.7-test-data-generator.md) | 0.4 | Draft |
| [0.8 Institutions and accounts](0.8-institutions-accounts.md) | 0.6, 0.7 | Draft |
| [0.9 Cash deposits, withdrawals and transfers](0.9-cash-movements.md) | 0.8 | Draft |
| [0.10 Record a purchase and see holdings](0.10-record-purchase.md) | 0.9 | Draft |
| [0.11 Record a sale with FIFO gain](0.11-record-sale.md) | 0.10 | Draft |
| [0.12 Dividends, interest, fees and taxes](0.12-income-fees-taxes.md) | 0.10 | Draft |
| [0.13 Fund traspasos](0.13-traspasos.md) | 0.11 | Draft |
| [0.14 Opening balances and splits](0.14-opening-balances-splits.md) | 0.11 | Draft |
| [0.15 Edit and delete events](0.15-edit-delete-events.md) | 0.10 to 0.14 | Draft |
| [0.16 Export and delete my data](0.16-export-delete-data.md) | 0.15 | Draft |
| [0.17 Backups and restore drill](0.17-backups-restore.md) | 0.4 | Draft |

## Phase 3: Prices

| Feature | Depends on | Status |
|---|---|---|
| [0.18 Daily prices](0.18-daily-prices.md) | R1, 0.10 | Draft |
| [0.19 Exchange rates](0.19-exchange-rates.md) | 0.18 | Draft |
| [0.20 Manual prices](0.20-manual-prices.md) | 0.18 | Draft |
| [0.21 Current value and unrealised gain](0.21-current-value.md) | 0.18, 0.19, 0.20 | Draft |

## Phase 4: Imports

| Feature | Depends on | Status |
|---|---|---|
| [0.22 Import from Trade Republic](0.22-import-trade-republic.md) | R2, 0.15 | Draft |
| [0.23 Duplicate detection and import undo](0.23-import-duplicates-undo.md) | 0.22 | Draft |
| [0.24 Import from MyInvestor](0.24-import-myinvestor.md) | 0.23, 0.13 | Draft |

## Phase 5: Performance

| Feature | Depends on | Status |
|---|---|---|
| [0.25 Portfolio value over time](0.25-value-over-time.md) | 0.21 | Draft |
| [0.26 Time-weighted and money-weighted return](0.26-returns.md) | 0.25 | Draft |
| [0.27 Benchmark comparison](0.27-benchmark-comparison.md) | 0.26 | Draft |
| [0.28 Overall investment dashboard](0.28-overall-dashboard.md) | 0.27 | Draft |
| [0.29 Views by broker, class and type](0.29-portfolio-views.md) | 0.28 | Draft |

## Phase 6: Other assets and schedules

| Feature | Depends on | Status |
|---|---|---|
| [0.30 Savings accounts and term deposits](0.30-savings-deposits.md) | 0.12, 0.29 | Draft |
| [0.31 Bonds](0.31-bonds.md) | 0.12, 0.20 | Draft |
| [0.32 Cryptocurrencies](0.32-crypto.md) | 0.11, 0.18 | Draft |
| [0.33 Precious metals](0.33-precious-metals.md) | 0.20 | Draft |
| [0.34 Scheduled investments](0.34-scheduled-investments.md) | 0.10 | Draft |
| [0.35 Match scheduled investments with imports](0.35-match-schedules-imports.md) | 0.23, 0.34 | Draft |

## Phase 7: Public release

| Feature | Depends on | Status |
|---|---|---|
| [0.36 Public demo](0.36-public-demo.md) | 0.29, 0.35 | Draft |
| [0.37 Security review](0.37-security-review.md) | 0.36 | Draft |
| [0.38 Portfolio documentation and public release](0.38-public-release.md) | 0.37 | Draft |

## Phase 8: Personal finance

| Feature | Depends on | Status |
|---|---|---|
| [0.39 Everyday bank accounts](0.39-bank-accounts.md) | 0.9 | Outline |
| [0.40 Categories and subcategories](0.40-categories.md) | 0.39 | Outline |
| [0.41 Income](0.41-income.md) | 0.40 | Outline |
| [0.42 Expenses](0.42-expenses.md) | 0.40 | Outline |
| [0.43 Recurring bills and subscriptions](0.43-recurring-bills.md) | 0.34, 0.42 | Outline |
| [0.44 Money set aside for goals](0.44-savings-goals.md) | 0.39 | Outline |
| [0.45 Loans and mortgages](0.45-loans-mortgages.md) | 0.42 | Outline |
| [0.46 Bank file import](0.46-bank-import.md) | 0.23, 0.42 | Outline |
| [0.47 Net worth and personal finance dashboard](0.47-net-worth.md) | 0.28, 0.45 | Outline |
| [0.48 Grocery details](0.48-grocery-details.md) | 0.42 | Outline |

## Phase 9: More imports and notifications

| Feature | Depends on | Status |
|---|---|---|
| [0.49 Generic CSV import](0.49-generic-csv-import.md) | 0.23 | Outline |
| [0.50 Import from DEGIRO](0.50-import-degiro.md) | 0.23 | Outline |
| [0.51 Import from Interactive Brokers](0.51-import-interactive-brokers.md) | 0.23, 0.19 | Outline |
| [0.52 Import from Openbank](0.52-import-openbank.md) | 0.24 | Outline |
| [0.53 Import from Revolut](0.53-import-revolut.md) | 0.23, 0.32 | Outline |
| [0.54 Email notifications](0.54-email-notifications.md) | 0.17, 0.34 | Outline |