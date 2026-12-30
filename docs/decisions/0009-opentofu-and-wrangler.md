# 0009. OpenTofu for infrastructure, Wrangler for the app

Status: accepted, 2026-12-30

## Context

Infrastructure should be reviewed and reproducible, not configured by hand.

## Decision

OpenTofu manages databases, Access, email routing and existing DNS records. Wrangler manages the Worker, its settings and migrations.

## Alternatives

- **Wrangler only:** less to maintain, but DNS and login rules would be set by hand.
- **Terraform:** better known, with a more restrictive licence.

## Consequences

OpenTofu state may contain secrets and needs encrypted storage outside the repository. Existing DNS and email settings must be imported, not recreated.
