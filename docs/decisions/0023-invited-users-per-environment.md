# 0023. Invited users per environment

Status: accepted, 2026-12-31.

## Context

One list of invited users covered DEV, UAT and PROD. Cloudflare Access keeps a browser logged in across applications, so logging in to DEV also let that browser into PROD. DEV runs pull requests that are not merged yet, and PROD will hold real data.

## Decision

Each environment has its own list of invited users. The owner uses a different address for PROD than for DEV.

## Alternatives

- **One list and shorter sessions:** still lets the same login into PROD, only for less time.
- **One list and a login on every visit:** not possible across applications without also asking much more often within each one.

## Consequences

The deployer needs more than one address, although they can all reach one mailbox. The code does not refuse an address that is on two lists, so keeping them apart is up to the deployer. Automated test tokens still reach DEV and UAT and never PROD.