# TusDineros

A private app for tracking investments across brokers: what you own, what it cost, what it is worth, and how it compares with the market. Personal finance tracking will follow.

**Status:** early development. The app has its sections, in English and Spanish, but no figures yet. It can be deployed to DEV, UAT and PROD.

## Principles

- **No bank or broker connections.** Users enter transactions or import files they exported themselves.
- **Correct figures first.** Holdings and gains are calculated from transactions, using exact decimals and tested examples.
- **Your data can leave.** Full export and deletion are part of the first version.
- **No running costs.** Built to stay within free plans.

## Run it locally

You need [Node.js](https://nodejs.org) 22.22.2 or newer. No Cloudflare account is needed.

```bash
git clone https://github.com/OWNER/TusDineros.git
cd TusDineros
npm ci
npm run dev
```

Replace `OWNER` with the account that hosts this repository. Open the address it prints. **Settings** should show **Server and database OK**.

| Command | What it does |
|---|---|
| `npm run check` | Everything a pull request runs: linting, types, tests and build |
| `npm test` | Tests only |
| `npm run e2e` | Browser tests against a temporary copy. Run `npx playwright install chromium` once first. |
| `npm run test-data` | Fills your local copy with invented data |
| `npm run format` | Fixes formatting, line endings and final newlines |

## Deploy your own

You can run your own copy in your own Cloudflare account. Your settings and secrets stay in a private repository of yours. Follow [deploy your own](docs/deploy.md).

## License

[PolyForm Noncommercial 1.0.0](LICENSE.md): you may use, change and share this for any noncommercial purpose. Commercial use is not allowed.

## Contributing

Changes reach `main` only through a pull request whose title starts with `feature:`, `fix:`, `chore:` or `docs:`. The title decides the [version](docs/plan.md#versions).

Every file is UTF-8 with LF line endings and no final newline. See [decision 0019](docs/decisions/0019-file-format.md).

## Documentation

| Document | Content |
|---|---|
| [Deploy your own](docs/deploy.md) | How to run your own copy |
| [Plan](docs/plan.md) | Scope, architecture, environments, backups and roadmap |
| [Data model](docs/data-model.md) | Tables, rules and worked examples |
| [Features](docs/features/README.md) | How features are defined, and their current status |
| [Decisions](docs/decisions/README.md) | What was chosen, and why |

## Stack

TypeScript, React, Cloudflare Workers and D1, OpenTofu, and GitHub Actions.

## Privacy

This repository is public. It must never contain real financial data, broker exports, personal email addresses or secrets. All sample data is invented.