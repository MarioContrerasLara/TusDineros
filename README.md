# TusDineros

A private app for tracking investments across brokers: what you own, what it cost, what it is worth, and how it compares with the market. Personal finance tracking will follow.

**Status:** planning. There is no application code yet.

## Principles

- **No bank or broker connections.** Users enter transactions or import files they exported themselves.
- **Correct figures first.** Holdings and gains are calculated from transactions, using exact decimals and tested examples.
- **Your data can leave.** Full export and deletion are part of the first version.
- **No running costs.** Built to stay within free plans.

## Documentation

| Document | Content |
|---|---|
| [Plan](docs/plan.md) | Scope, architecture, environments, backups and roadmap |
| [Data model](docs/data-model.md) | Tables, rules and worked examples |
| [Features](docs/features/README.md) | How features are defined, and their current status |
| [Decisions](docs/decisions/README.md) | What was chosen, and why |

## Stack

TypeScript, React, Cloudflare Workers and D1, OpenTofu, and GitHub Actions.

## Privacy

This repository is public. It must never contain real financial data, broker exports, personal email addresses or secrets. All sample data is invented.
