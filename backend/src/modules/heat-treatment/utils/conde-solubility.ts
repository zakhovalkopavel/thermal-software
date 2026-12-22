import { brentq } from '../../../common/utils/root-finding';
import { SOLUTION_PROPERTY } from '../constants/solution-property.constants';
import { SolubilityBranch } from '../types/solubility-branch.type';

/**
 * Conde solubility boundary θ(ξ) and its crystallization inverse w_sat(T).
 */
export class CondeSolubility {
  /** Reduced temperature θ = T/Tc on one printed branch. */
  static theta(xi: number, branch: SolubilityBranch): number {
    const [a0, a1, a2, a3] = branch.coefficients;
    if (branch.form === 'licl-ice') {
      return a0 + a1 * xi + a2 * xi ** 2.5;
    }
    if (branch.form === 'cacl2-ice') {
      return a0 + a1 * xi + a2 * xi ** 2 + (a3 ?? 0) * xi ** 7.5;
    }
    return branch.coefficients.reduce((sum, coeff, index) => sum + coeff * xi ** index, 0);
  }

  /**
   * Salt crystallization concentration at T.
   * The stable boundary is the upper envelope of the printed hydrate curves
   * (the solid reached first on cooling). The search starts where that
   * envelope meets the ice line.
   */
  static crystallization(
    temperatureK: number,
    criticalTemperatureK: number,
    branches: SolubilityBranch[],
  ): { massFraction: number; solid: string; ref: string; page?: number } | undefined {
    const ice = branches.find((branch) => branch.ice);
    const crystals = branches.filter((branch) => !branch.ice);
    if (!ice || crystals.length === 0) return undefined;
    const envelope = (xi: number): number => Math.max(
      ...crystals.map((branch) => CondeSolubility.theta(xi, branch)),
    );
    const eutectic = CondeSolubility.root(
      (xi) => CondeSolubility.theta(xi, ice) - envelope(xi),
      1e-4,
      SOLUTION_PROPERTY.MASS_FRACTION_OPEN_MAX,
    );
    const target = temperatureK / criticalTemperatureK;
    if (eutectic === undefined || !(target > 0) || !(target < 1)) return undefined;
    const massFraction = CondeSolubility.root(
      (xi) => envelope(xi) - target,
      eutectic,
      SOLUTION_PROPERTY.MASS_FRACTION_OPEN_MAX,
    );
    if (massFraction === undefined) return undefined;
    const solid = crystals.reduce((best, branch) => (
      CondeSolubility.theta(massFraction, branch) > CondeSolubility.theta(massFraction, best)
        ? branch
        : best
    ));
    return {
      massFraction,
      solid: solid.solid,
      ref: solid.ref,
      page: solid.page,
    };
  }

  /**
   * Ice-limb freeze-out composition on the ice branch (0 °C to the eutectic).
   * The returned mass fraction is the freeze-out limit, not salt solubility.
   */
  static freezeOut(
    temperatureK: number,
    criticalTemperatureK: number,
    branches: SolubilityBranch[],
  ): { massFraction: number; ref: string; page?: number } | undefined {
    const ice = branches.find((branch) => branch.ice);
    if (!ice) return undefined;
    const target = temperatureK / criticalTemperatureK;
    if (!(target > 0) || !(target < 1)) return undefined;
    const massFraction = CondeSolubility.root(
      (xi) => CondeSolubility.theta(xi, ice) - target,
      0,
      SOLUTION_PROPERTY.MASS_FRACTION_OPEN_MAX,
    );
    if (massFraction === undefined) return undefined;
    return { massFraction, ref: ice.ref, page: ice.page };
  }

  private static root(
    f: (x: number) => number,
    lo: number,
    hi: number,
  ): number | undefined {
    if (!(hi > lo)) return undefined;
    const steps = SOLUTION_PROPERTY.SIGN_SAMPLES;
    let previousX = lo;
    let previousY = f(lo);
    if (previousY === 0) return lo;
    for (let i = 1; i <= steps; i += 1) {
      const x = lo + ((hi - lo) * i) / steps;
      const y = f(x);
      if (!Number.isFinite(previousY) || !Number.isFinite(y)) {
        previousX = x;
        previousY = y;
        continue;
      }
      if (y === 0) return x;
      if (previousY * y < 0) {
        return brentq(f, previousX, x, SOLUTION_PROPERTY.ROOT_TOL).root;
      }
      previousX = x;
      previousY = y;
    }
    return undefined;
  }
}
