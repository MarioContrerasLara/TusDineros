# 0025. Build in parallel, merge in number order

Status: accepted, 2027-01-01.

## Context

The first features were built one by one, because each created structure that the next one needed. Later features depend less on each other. Building several at once saves time, but the result must be the same as building them one by one.

## Decision

- A feature starts only when everything it needs is merged. Up to three features that do not need each other are built together. This is one round.
- Everything is merged in number order, so a feature's number is still its version ([decision 0012](0012-automatic-versions.md)).
- One Claude session coordinates. It gives each helper one feature, in its own copy of the repository, and reviews the result.
- Features not yet built were renumbered once to fit the rounds.

## Alternatives

- **One by one:** the simplest, but 30 rounds for 0.6 to 0.35 instead of 14.
- **More than three at once:** saves nothing, because the other features are waiting for earlier ones.
- **Keep the old numbers:** 19 rounds, because finished features would wait for lower numbers.
- **Separate numbers and versions:** nothing would wait, but every feature would have two numbers.
- **One independent session per feature:** the owner would have to follow them all and keep the order.

## Consequences

Each merge means updating and checking the next pull request again. `main` requires this, and it is what makes the result the same: every feature is tested together with those merged before it. A delayed feature delays the higher numbers, unless it is moved back and renumbered. The owner still approves, tries and merges each feature, so the time saved is less than the number of rounds suggests.