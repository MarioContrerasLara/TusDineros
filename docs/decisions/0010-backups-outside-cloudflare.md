# 0010. Encrypted backups outside Cloudflare

Status: accepted, 2026-12-30

## Context

Cloudflare's free plan can restore only the last 7 days, and only while the account is available.

## Decision

Export PROD every night, verify it, encrypt it and store it in a private Backblaze B2 bucket. GitHub holds only the encrypting key.

## Alternatives

- **Cloudflare recovery only:** does not protect against losing the account.
- **GitHub artifacts:** not suitable, because the repository is public.

## Consequences

Up to a day of data can be lost in the worst case. Recovery needs two keys kept by the owner. Data is briefly readable on the GitHub machine during the export.