import { brent } from '../../../common/utils/optimization';
import { brentq } from '../../../common/utils/root-finding';
import { FLUIDIZED_BED_OPTIMUM } from '../constants/fluidized-bed-optimum.constants';

/** Flow velocity of the highest wall h between U_mf and U_t. Stateless. */
export class FluidizedBedOptimum {
  /**
   * A scan brackets the maximum and golden-section search refines it. Coarse
   * particles have no peak: h stays flat up to U_t. The lowest velocity on that
   * plateau is returned then, so the bed is not placed at its terminal velocity.
   */
  static velocity(
    U_mf_m_s: number,
    U_t_m_s: number,
    nusselt: (U_m_s: number) => number | undefined,
  ): number | undefined {
    const { scanIntervals: n, tolerance, plateauShare } = FLUIDIZED_BED_OPTIMUM;
    const at = (share: number) => U_mf_m_s * (U_t_m_s / U_mf_m_s) ** share;
    const value = (share: number) => nusselt(at(share)) ?? 0;
    const scan = Array.from({ length: n - 1 }, (_, i) => value((i + 1) / n));
    const scanMax = Math.max(...scan);
    if (!(scanMax > 0)) return undefined;

    if (scan[scan.length - 1] >= plateauShare * scanMax) {
      const target = plateauShare * scanMax;
      const first = scan.findIndex((item) => item >= target) + 1;
      if (first === 1) return at(first / n);
      return at(brentq((share) => value(share) - target, (first - 1) / n, first / n, tolerance).root);
    }
    const best = scan.indexOf(scanMax) + 1;
    return at(brent((share) => -value(share), (best - 1) / n, (best + 1) / n, tolerance).x[0]);
  }
}
