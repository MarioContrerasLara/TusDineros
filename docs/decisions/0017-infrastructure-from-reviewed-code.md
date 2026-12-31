# 0017. Infrastructure changes from reviewed code only, DNS and email later

Status: accepted, carried out differently since [0020](0020-deploy-from-a-private-repository.md). Was: accepted, 2026-12-30. Narrows [0009](0009-opentofu-and-wrangler.md) for now.

## Context

Planning with OpenTofu runs the configuration with a real token, and even a read-only database permission may allow reading data. Importing the existing DNS and email settings risks breaking email and handling private forwarding addresses.

## Decision

Pull requests only check format and validity. Plan and apply run on `main`, with approval in between. The first version creates only new resources; existing DNS records and email routing are left alone.

## Alternatives

- **Plan on pull requests:** changes are visible before merging, but unreviewed code gets a token.
- **Import everything now:** fully reproducible from the start, with more risk on the first run.

## Consequences

The effect of a change is seen after merging, before approving. A mistake needs a second pull request. DNS and email stay configured by hand until a later change imports them.