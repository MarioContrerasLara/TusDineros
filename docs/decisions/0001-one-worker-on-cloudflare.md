# 0001. One application on Cloudflare's free plan

Status: accepted, 2026-12-30

## Context

The project must cost nothing beyond the domain and need little maintenance.

## Decision

A single Cloudflare Worker serves the site and the API, with D1 as the database. Financial rules live in a module that does not depend on Cloudflare.

## Alternatives

- **Cloudflare Pages:** works, but Cloudflare now steers new projects to Workers.
- **Microservices:** more to deploy and monitor, with no benefit at this size.

## Consequences

Free limits shape the design, especially 10 ms of CPU per request. Exceeding a daily limit causes errors, not charges. Moving away would mean replacing the API layer and database access, not the financial rules.
