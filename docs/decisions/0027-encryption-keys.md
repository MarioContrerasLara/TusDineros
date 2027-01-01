# 0027. One encryption key per environment, kept by the deployer

Status: proposed, 2027-01-01. Accepted when the spec of 0.8 is merged.

## Context

[Decision 0007](0007-encrypt-sensitive-text.md) encrypts names, notes and account numbers, with a key outside the database. It did not say how, or where the key comes from. 0.8 is the first version that stores such text.

## Decision

- **Method:** AES-256-GCM, which browsers, Node and Workers include. It also detects altered text. Each value is tied to its table, column and record, so it cannot be moved to another place.
- **Key:** 32 random bytes for each environment, called `DATA_KEY`. It is stored as a secret of the GitHub environment in the private repository. The deployment hands it to the Worker as a secret.
- **Copy:** the deployer keeps one outside GitHub and Cloudflare, because neither shows a secret again.
- **Key number:** every encrypted text starts with the number of its key. A later version can then replace the key step by step (0.37).
- **Check:** the database holds one encrypted word. A deployment that cannot read it stops.
- **The build and the tests of the version being deployed never see the key.** Only the pinned version's scripts and the running app do, as with the Cloudflare token ([decision 0020](0020-deploy-from-a-private-repository.md)).

## Alternatives

- **Typing the key into Cloudflare by hand:** one place less that holds it, but easy to forget or mistype, and test data could not be encrypted during a deployment.
- **Cloudflare Secrets Store:** made for sharing secrets between Workers. We have one Worker per environment, and the key must still be known during a deployment.
- **One key per user:** limits the damage of a leaked key only if those keys are kept somewhere else, which brings back the same question.

## Consequences

Whoever controls the private repository's workflows can obtain the key, which was already true for the data itself. Losing every copy of the key makes the encrypted texts unreadable for good, so the backup guide (0.10) includes it. Encrypted text cannot be sorted or searched by the database; the app does it after reading.