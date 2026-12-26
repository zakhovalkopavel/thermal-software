import { CHURCHILL_FRICTION as C } from '../constants/churchill-friction.constants';

/**
 * Churchill 1977 friction factor eq. (18). Returns Darcy f = 8 × Churchill f.
 * Stateless.
 */
export class ChurchillPipeFriction {
  static darcy(re: number, roughness_m: number, diameter_m: number): number {
    if (!(re > 0) || !(diameter_m > 0)) {
      throw new Error('Churchill friction requires Re and diameter.');
    }
    const roughnessRatio = Math.max(0, roughness_m) / diameter_m;
    const a = (C.A_PREFACTOR * Math.log(
      1 / ((C.A_RE_PREFACTOR / re) ** C.A_RE_EXPONENT + C.ROUGHNESS_PREFACTOR * roughnessRatio),
    )) ** C.A_EXPONENT;
    const b = (C.B_NUMERATOR / re) ** C.B_EXPONENT;
    const churchillF = ((C.LAMINAR_PREFACTOR / re) ** C.LAMINAR_EXPONENT
      + ((a + b) ** C.SUM_EXPONENT)) ** C.OUTER_EXPONENT;
    return C.DARCY_FACTOR * churchillF;
  }
}
