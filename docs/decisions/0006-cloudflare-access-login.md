# 0006. Log in with Cloudflare Access

Status: accepted, 2026-12-30

## Context

The first version is for a small invited group.

## Decision

Access controls who enters. The app verifies the Access token on every request and filters all data by owner.

## Alternatives

- **Email and password:** needs recovery, verification and slow hashing that fits the free CPU limit badly.
- **Own passkey login:** a good future option, but more to build and secure.

## Consequences

Users must be invited, up to 50 on the free plan. Opening registration to the public would need a new login system.
