# 0014. Stay on Cloudflare's Vite plugin 1.x

Status: accepted for now, to be reviewed, 2026-12-30

## Context

Version 2 of `@cloudflare/vite-plugin` was released in December 2026. It no longer reads Wrangler's configuration, and it deploys with a new tool called `cf`. Cloudflare's documentation still described it as beta.

## Decision

Use the maintained 1.x line, which works with Wrangler as decided in [0009](0009-opentofu-and-wrangler.md).

## Alternatives

- **Version 2 and `cf`:** where Cloudflare appears to be heading, but very new. It would change a decision already taken.
- **No Cloudflare plugin:** local development would no longer run in the same runtime as production.

## Consequences

We will probably need to migrate later, ideally while the app is still small. Dependabot is told not to propose version 2. Review this before 1.0, or sooner if 1.x stops being maintained.
