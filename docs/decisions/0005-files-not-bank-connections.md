# 0005. Import files, processed in the browser

Status: accepted, 2026-12-30

## Context

Connecting to banks or brokers would mean handling access to people's money.

## Decision

Users export files themselves. The browser reads them, shows a preview, and sends only the confirmed transactions.

## Alternatives

- **Bank or broker connections:** more convenient, but a much greater security risk.
- **Processing on the server:** exposes the whole file and may exceed the CPU limit.

## Consequences

Imports are manual, and each broker's format needs maintenance when it changes. The server must validate everything again, because browser data cannot be trusted.
