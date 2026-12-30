# 0018. OpenTofu state in Cloudflare R2

Status: accepted, 2026-12-30

## Context

OpenTofu has to keep a record of what it created, and GitHub Actions starts from an empty machine each time. The owner wants this in Cloudflare and free.

## Decision

A private R2 bucket in the EU. The state and saved plans are encrypted before they are uploaded, and the state is locked while a run uses it.

## Alternatives

- **Backblaze B2:** a separate company, but another account, and it appears not to support locking.
- **No OpenTofu:** no state, but login rules would be set up by hand.

## Consequences

The state shares the account it describes, which matters little: without the account there is nothing left to describe. The bucket is created by hand once. Use beyond the free allowance would be billed. Locking with R2 is reported to work but is not confirmed by us, so the workflow also allows only one run at a time. This does not decide where database backups go.