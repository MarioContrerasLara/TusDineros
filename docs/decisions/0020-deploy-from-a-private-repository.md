# 0020. Deploy from a private repository

Status: accepted, 2026-12-30

## Context

Anyone should be able to deploy their own copy of the app. The public repository should hold nothing specific to one deployment, and no personal details.

## Decision

Each deployer has a private repository with their settings and secrets, and runs their deployments there. The public repository holds only code, shared workflows, templates and tests.

## Alternatives

- **The public repository deploys, reading private settings:** keeps the approval button, but domains appear in public logs, and others would have to fork.

## Consequences

On GitHub Free, a private repository has no environments, approval button or branch protection. Applying a plan becomes a second run started by hand, and secrets are available to every workflow in that repository. This changes how [decision 0017](0017-infrastructure-from-reviewed-code.md) is carried out. A public pull request can no longer deploy to DEV by itself; 0.4 has to decide how that happens.