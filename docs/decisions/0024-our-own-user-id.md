# 0024. Users have an ID of our own

Status: accepted, 2026-12-31.

## Context

Data must stay linked to its owner for years, through address changes, changes in Cloudflare and restored backups. Access gives each login an email address and an ID of its own.

## Decision

Each user has an ID that the app creates. Data points to that ID. A login is matched to a user by email address, which Access has checked by sending it a code.

## Alternatives

- **The email address as the ID:** simple, but changing address means an empty account.
- **Cloudflare's user ID:** it changes if a person is removed and added again, or with another Zero Trust organization, so restored data could end up without an owner.

## Consequences

Changing address is one change to one record. Whoever controls the mailbox can reach the data.