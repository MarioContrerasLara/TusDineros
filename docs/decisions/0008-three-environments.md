# 0008. DEV, UAT and PROD with manual release

Status: accepted, carried out differently since [0022](0022-deployments-started-by-hand.md). Was: accepted, 2026-12-30

## Context

New features need to be tried and retested before they touch real data.

## Decision

Pull requests go to DEV, `main` goes to UAT, and the owner releases the same tested commit to PROD. DEV and UAT contain only generated data.

## Alternatives

- **One branch per environment:** branches drift apart, so what was tested is not what is released.
- **Automatic release to PROD:** faster, but a bad database change could reach real data unattended.

## Consequences

DEV is shared, so only one feature can be tried there at a time. Database changes must stay compatible with the previous version of the app.