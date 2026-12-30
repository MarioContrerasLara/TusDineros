# 0007. Encrypt sensitive text fields

Status: accepted, 2026-12-30

## Context

A leaked database copy should reveal as little as practical.

## Decision

The app encrypts account names, notes and account identifiers. The key is stored outside the database, and each environment has its own.

## Alternatives

- **Cloudflare's standard encryption only:** simpler, but a leaked export would be fully readable.
- **End-to-end encryption:** hides data from the operator, but a lost key means lost data.

## Consequences

Encrypted fields cannot be searched in the database. Amounts, dates and assets stay readable. The operator can still technically read everything. Losing the key makes these fields unrecoverable.
