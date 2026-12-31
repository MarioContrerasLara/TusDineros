# R1 Check price sources for real assets

Status: draft  
Depends on: none

## Goal

We know where the price of every asset we hold will come from before building anything that depends on it.

## Included

- Test each real ISIN against candidate providers
- Compare free limits, history, delay and terms of use
- A written recommendation, with a main source and a fallback

## Not included

- Application code, or automatic price updates (0.18)

## Rules and examples

- An asset counts as covered only if the returned price and date match an official source.
- Terms must allow use by a small private group. The public demo is checked separately.
- Assets without a source are marked "manual price".

## Data changes

None.

## Acceptance criteria

- [ ] Every ISIN is marked as covered or manual
- [ ] The limits and terms of the chosen provider are recorded with links
- [ ] The published result contains no personal list of holdings

## Test steps for the owner

1. Send the ISINs, without amounts.
2. Compare three of the prices found with your broker's screen.

## Open questions

1. If most index funds have no free source, is a weekly manual price acceptable?