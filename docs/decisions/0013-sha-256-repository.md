# 0013. SHA-256 repository

Status: accepted, 2026-12-30

## Context

Git identifies commits and files with a hash. The long-standing format is SHA-1; SHA-256 is the newer and stronger one. GitHub offers SHA-256 repositories as a public preview, and the format is chosen when a repository is created.

## Decision

Keep this repository in SHA-256, as chosen by the owner.

## Alternatives

- **SHA-1:** the widest tool support today.

## Consequences

Some tools may assume the shorter SHA-1 identifiers. Every new tool or GitHub Action must be tested with this repository before we depend on it. GitHub cannot convert a repository, so changing format would mean creating a new one.