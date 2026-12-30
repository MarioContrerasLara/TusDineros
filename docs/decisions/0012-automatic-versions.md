# 0012. Automatic versions and releases

Status: accepted, 2026-12-30

## Context

Every change on `main` should have a clear version, without anyone choosing numbers by hand.

## Decision

Versions follow major.middle.patch and stay at `0.x` during initial development. A GitHub Action tags every commit on `main` and creates a release for it:

- A title containing the word `feature` raises the middle number.
- A title starting with `fix` or `chore` raises the patch number, even if it also mentions a feature.
- Any other title raises the patch number.

The major number is only changed by hand.

## Alternatives

- **A release tool such as semantic-release:** more functions, but more configuration and dependencies than these rules need.
- **Versions chosen by hand:** easy to forget or repeat.
- **Tagging branches too:** unfinished work would receive versions.

## Consequences

Commit titles now matter: a wrong word gives a wrong version. Pull requests must be squashed so that one feature creates one version. There will be many small releases. A release does not mean that the version is running in PROD.
