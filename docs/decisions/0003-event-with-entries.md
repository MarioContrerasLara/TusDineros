# 0003. Each financial action is one event with several entries

Status: accepted, 2026-12-30

## Context

Purchases, transfers, fund traspasos and mortgages change more than one thing at once.

## Decision

Store one event, plus one entry for each account and asset it changes. Forms stay simple and the app creates the entries.

## Alternatives

- **One row per action:** simpler at first, but two-sided actions need linked rows and special rules.
- **Full double-entry accounting:** stricter, but more concepts to build and explain.

## Consequences

Queries are slightly more complex. Each event type needs its own validation rules, because entries do not have to balance to zero.
