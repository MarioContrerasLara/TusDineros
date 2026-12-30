# 0002. TypeScript and React

Status: accepted, 2026-12-30

## Context

One person directs the project, and the same calculations are useful in the browser and on the server.

## Decision

TypeScript everywhere, with React for the interface.

## Alternatives

- **Rust:** very fast, but speed is not the bottleneck and it adds a second language.
- **Vue or Svelte:** good options with smaller ecosystems.
- **Python:** also needs a second language for the interface.

## Consequences

Ordinary JavaScript numbers cause rounding errors, so money and units always use an exact decimal library.
