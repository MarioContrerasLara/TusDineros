# 0004. Store daily prices

Status: accepted, 2026-12-30

## Context

The draft proposed fetching prices from outside services on demand. Charts and benchmarks need long histories, and free services allow few requests.

## Decision

Fetch closing prices once a day and store them, shared by all users. Manual prices are always possible.

## Alternatives

- **Fetch on every visit:** slower, uses up quotas and fails when the provider does.

## Consequences

Prices are daily, not live. Provider terms must be checked before use, particularly for the public demo.
