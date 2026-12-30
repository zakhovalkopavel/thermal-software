import { FlowGeometry } from '../enums/flow-geometry.enum';
import { WHITAKER } from '../constants/whitaker.constants';

/**
 * Whitaker 1972 staggered tube-bank Nu, eqs. (58)/(59).
 * Inline bundles fail, as printed on p. 369.
 * Stateless.
 */
export class WhitakerTubeBank {
  static nusselt(
    re: number,
    pr: number,
    mu: number,
    muSurface: number,
    geometry: FlowGeometry,
  ): number {
    if (geometry !== FlowGeometry.TUBE_BANK_STAGGERED) {
      throw new Error('Whitaker tube-bank Nu is printed for staggered bundles only.');
    }
    const viscosity = (mu / muSurface) ** WHITAKER.TUBE_BANK_VISCOSITY_EXPONENT;
    const prTerm = pr ** WHITAKER.TUBE_BANK_PR_EXPONENT;
    if (re < WHITAKER.TUBE_BANK_RE_SWITCH) {
      return WHITAKER.TUBE_BANK_LOW_PREFACTOR * (re ** WHITAKER.TUBE_BANK_LOW_RE_EXPONENT)
        * prTerm * viscosity;
    }
    return (WHITAKER.TUBE_BANK_LAMINAR * (re ** WHITAKER.TUBE_BANK_LAMINAR_RE)
      + WHITAKER.TUBE_BANK_TURBULENT * (re ** WHITAKER.TUBE_BANK_TURBULENT_RE))
      * prTerm * viscosity;
  }
}
