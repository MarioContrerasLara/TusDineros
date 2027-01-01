# R2 Check real broker export formats

Status: draft  
Depends on: none

## Goal

We know exactly what Trade Republic and MyInvestor exports contain.

## Included

- Column names, date and number formats, transaction types and missing information
- Invented sample files with the same structure

## Not included

- Import code (0.23 and 0.27), other brokers

## Rules and examples

- Real files stay outside the repository and are never copied into it.
- Sample files use invented assets, amounts, dates and references.

## Data changes

None.

## Acceptance criteria

- [ ] Each format is documented, including what it does not contain
- [ ] Every transaction type found has an invented example
- [ ] No value from a real file appears in the repository

## Test steps for the owner

1. Export the full history from both platforms and keep the files in a private folder.
2. Check that the sample files contain nothing you recognise as yours.

## Open questions

1. Does MyInvestor export CSV or Excel, and does one file cover all funds?
2. How does each platform show traspasos, fees and withheld tax?