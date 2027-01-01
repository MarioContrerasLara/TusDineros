// Something that the rules do not allow. The app turns the reason into a sentence for the user: see
// src/web/features/accounts/reasons.ts.
export class Refused extends Error {
  constructor(
    readonly status: 400 | 404 | 409,
    readonly reason:
      | 'invalid'
      | 'not_found'
      | 'looks_the_same'
      | 'cash_looks_the_same'
      | 'cash_not_available'
      | 'cash_in_use'
      | 'institution_exists',
  ) {
    super(reason);
  }
}