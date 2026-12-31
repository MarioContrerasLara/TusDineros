# 0022. Deployments are started by hand

Status: accepted, 2026-12-31. Changes how [0008](0008-three-environments.md) and [0015](0015-testing-levels.md) are carried out.

## Context

Since [0020](0020-deploy-from-a-private-repository.md), deployments run in each deployer's private repository. The public repository cannot start them without holding a key to it.

## Decision

The owner starts every deployment, to DEV, UAT or PROD, from the private repository. Every pull request is tested in the public repository against a temporary copy of the app, and must pass to be merged. End-to-end tests also run against DEV each time something is deployed there.

## Alternatives

- **The public repository signals the private one:** automatic, but it would hold a token able to run workflows there, including infrastructure changes.
- **The private repository checks for changes on a timer:** automatic and without that token, but delayed, and it uses up free private-repository minutes.

## Consequences

No key to a deployment is in the public repository, and pull requests from forks and Dependabot are tested like any other. DEV and UAT do not update by themselves. The check that blocks merging does not see the real Cloudflare setup, so problems specific to it appear only after deploying.