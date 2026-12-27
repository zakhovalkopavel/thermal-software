import {
  besselI0Scaled,
  besselI1Scaled,
  besselK0Scaled,
  besselK1Scaled,
} from '../../../common/utils/bessel';
import { ANNULAR_FIN } from '../constants/annular-fin.constants';

/** Rectangular annular-fin efficiency. Stateless. */
export class AnnularFinEfficiency {
  static evaluate(
    h_W_m2K: number,
    conductivity_W_mK: number,
    thickness_m: number,
    rootRadius_m: number,
    tipRadius_m: number,
  ): number {
    if (!(h_W_m2K > 0) || !(conductivity_W_mK > 0) || !(thickness_m > 0)) {
      throw new Error('Annular fin efficiency needs h, fin conductivity, and thickness.');
    }
    if (!(rootRadius_m > 0) || !(tipRadius_m > rootRadius_m)) {
      throw new Error('Annular fin efficiency needs tip radius greater than root radius.');
    }
    const tipCorrected = tipRadius_m + ANNULAR_FIN.tipHalfThickness * thickness_m;
    const m = Math.sqrt(
      ANNULAR_FIN.bothFaces * h_W_m2K / (conductivity_W_mK * thickness_m),
    );
    const root = m * rootRadius_m;
    const tip = m * tipCorrected;
    const decay = Math.exp(-2 * (tip - root));
    const numerator = besselK1Scaled(root) * besselI1Scaled(tip)
      - decay * besselI1Scaled(root) * besselK1Scaled(tip);
    const denominator = besselK0Scaled(root) * besselI1Scaled(tip)
      + decay * besselI0Scaled(root) * besselK1Scaled(tip);
    const eta = (2 * rootRadius_m / (m * (tipCorrected ** 2 - rootRadius_m ** 2)))
      * (numerator / denominator);
    if (!(eta > 0)) {
      throw new Error('Annular fin efficiency evaluated outside (0, 1].');
    }
    return Math.min(eta, ANNULAR_FIN.efficiencyMax);
  }
}
