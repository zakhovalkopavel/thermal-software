/**
 * Compares an evaluation with a number the source printed as its own result.
 * `halfLastUnit` is half of the last printed digit, in the same unit as both arguments.
 */
export class AuthorCheckpoint {
  static matchesRounding(computed: number, printed: number, halfLastUnit: number): boolean {
    return Math.abs(computed - printed) <= halfLastUnit;
  }
}
