import { WHITAKER } from '../constants/whitaker.constants';

/**
 * Whitaker 1972 flat-plate family, eqs. (23)–(29).
 * Uses (28) when wall viscosity is known, otherwise (27).
 * Stateless.
 */
export class WhitakerFlatPlate {
  static nusselt(re: number, pr: number, mu: number, muSurface: number | undefined): number {
    const core = WHITAKER.PLATE_PREFACTOR * (pr ** WHITAKER.PLATE_PR_EXPONENT)
      * ((re ** WHITAKER.PLATE_RE_EXPONENT) - WHITAKER.PLATE_RE_OFFSET);
    if (muSurface === undefined || !(muSurface > 0)) return core;
    return core * ((mu / muSurface) ** WHITAKER.PLATE_VISCOSITY_EXPONENT);
  }
}
