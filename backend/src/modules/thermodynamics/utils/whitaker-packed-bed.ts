import { WHITAKER } from '../constants/whitaker.constants';

/**
 * Whitaker 1972 packed-bed Nu (54) with Reynolds number (51).
 * Superficial Re is converted with void fraction ε.
 * Stateless.
 */
export class WhitakerPackedBed {
  static nusselt(reSuperficial: number, pr: number, voidFraction: number | undefined): number {
    if (voidFraction === undefined || !(voidFraction >= 0) || !(voidFraction < 1)) {
      throw new Error('Whitaker packed bed requires epsilon in [0, 1).');
    }
    const re = reSuperficial / (1 - voidFraction);
    return (WHITAKER.PACKED_LAMINAR * (re ** WHITAKER.PACKED_LAMINAR_RE)
      + WHITAKER.PACKED_TURBULENT * (re ** WHITAKER.PACKED_TURBULENT_RE))
      * (pr ** WHITAKER.PACKED_PR_EXPONENT);
  }
}
