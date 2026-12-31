# 0015. Three levels of automated tests

Status: accepted, carried out differently since [0022](0022-deployments-started-by-hand.md). Was: accepted, 2026-12-30

## Context

Unit tests cannot show that the deployed app works: login, the database and the screens have to work together.

## Decision

Run unit and component tests on every pull request, end-to-end tests with Playwright against DEV, and smoke tests after each UAT and PROD deployment. Tests are written or updated with the feature they cover.

## Alternatives

- **Unit tests only:** fast, but problems would be found by hand.
- **End-to-end tests only on the CI machine:** simpler and needs no secrets, but would not test the real login or configuration.
- **Full end-to-end tests in PROD:** would write test data next to real data.

## Consequences

Pull requests take longer. The test browser needs its own access token, which the app must never accept as a user in PROD. DEV is shared, so runs wait for each other. End-to-end tests need maintenance when screens change.