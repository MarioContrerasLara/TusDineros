# 0016. One Cloudflare account for all environments

Status: accepted, 2026-12-30

## Context

Database permissions in Cloudflare appear to cover the whole account. A token used to deploy DEV could therefore reach the PROD database.

## Decision

DEV, UAT and PROD share one account.

## Alternatives

- **A second account for DEV and UAT:** real separation, but more setup, and no easy use of addresses on the domain.

## Consequences

The risk is reduced, not removed. Safeguards: the app is built in a job without a token; a separate job deploys and first checks that it targets the database of its environment; only branches of this repository receive secrets. Free daily limits are also shared between environments. Review this if Cloudflare offers per-database permissions.
