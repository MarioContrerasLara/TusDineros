# 0.N Feature name

Status: outline | draft | approved | building | in DEV | in UAT | released  
Depends on: other features  
Issue: link

## Goal

What the user can do afterwards, in one or two sentences.

## Included

## Not included

## Rules and examples

Use real figures. Each example becomes a test.

## Data changes

New tables or columns, and whether the previous app version still works with them.

## Acceptance criteria

- [ ] Something that can be observed as true or false

## Automated tests

Unit and end-to-end tests to add or change. See [testing](../plan.md#testing).

## How to test it

Every step says what to do, what you should see and who checks it.

**Checked by** says who does it each time:

| | |
|---|---|
| **DEV** | The automatic tests, in a browser on the real DEV site, after each deployment there |
| **Deployment** | The deployment itself, which stops if this fails |
| **Checks** | The automatic tests of the pull request, in a temporary copy or directly on the code |
| **Claude** | Claude, once, before handing over the pull request |
| **You** | Only a person can judge it. The other steps are optional for you |

Write this with the spec, before it is approved. Correct it while building, until every step matches the app. Steps follow each other, and the last ones remove what the first ones added.

Cover every action, every message and refusal, empty states and errors, both languages, light and dark, a phone and the keyboard, what another user cannot see, and what cannot be seen in the app.

### Before you start

Which user, and which invented data.

### A group of steps

| | Do this | You should see | Checked by |
|---|---|---|---|
| 1 | One action | What appears, with the exact words of the screen | DEV |

### After the release

| | Do this | You should see | Checked by |
|---|---|---|---|
| UAT | A short check on existing data | | **You** |
| PROD | What is safe to do with real data | | **You** |

## Open questions