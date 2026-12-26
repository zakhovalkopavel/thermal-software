import { VDI_G1_TRANSITIONAL as G1 } from '../constants/vdi-g1-transitional.constants';

/**
 * VDI 2010 G1 transitional pipe interpolation, printed p. 696 (29)–(37).
 * Auto uses the uniform-wall-temperature laminar branch.
 * Stateless.
 */
export class VdiG1Transitional {
  static nusselt(re: number, pr: number, diameter_m: number, length_m: number): number {
    if (!(diameter_m > 0) || !(length_m > 0)) {
      throw new Error('VDI G1 requires pipe diameter and length L.');
    }
    if (!(length_m >= diameter_m)) {
      throw new Error('VDI G1 requires d_i/l ≤ 1.');
    }
    const gamma = VdiG1Transitional.clamp(
      (re - G1.RE_LAMINAR) / (G1.RE_TURBULENT - G1.RE_LAMINAR),
    );
    const nuLam = VdiG1Transitional.laminarWallTemperature(pr, diameter_m / length_m);
    const nuTurb = VdiG1Transitional.turbulentAtTenThousand(pr, diameter_m / length_m);
    return (1 - gamma) * nuLam + gamma * nuTurb;
  }

  private static laminarWallTemperature(pr: number, dOverL: number): number {
    const gz = G1.RE_LAMINAR * pr * dOverL;
    const nu2 = G1.LAMINAR_T_GRAETZ * (gz ** G1.CUBIC_ROOT);
    const nu3 = ((G1.LAMINAR_T_ENTRY_NUMERATOR / (1 + G1.LAMINAR_T_ENTRY_PR * pr))
      ** G1.LAMINAR_T_ENTRY_EXPONENT) * (gz ** 0.5);
    return (G1.LAMINAR_T_CUBE_SUM + (nu2 - G1.LAMINAR_T_OFFSET) ** 3 + nu3 ** 3) ** G1.CUBIC_ROOT;
  }

  private static turbulentAtTenThousand(pr: number, dOverL: number): number {
    const xi = G1.TURBULENT_XI;
    return ((xi / 8) * G1.RE_TURBULENT * pr)
      / (1 + G1.GNIELINSKI_DENOM * Math.sqrt(xi / 8) * (pr ** G1.LENGTH_EXPONENT - 1))
      * (1 + dOverL ** G1.LENGTH_EXPONENT);
  }

  private static clamp(gamma: number): number {
    if (gamma < 0) return 0;
    if (gamma > 1) return 1;
    return gamma;
  }
}
