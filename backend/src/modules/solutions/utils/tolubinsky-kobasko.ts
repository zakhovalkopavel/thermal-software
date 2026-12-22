import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { TOLUBINSKY_KOBASKO } from '../constants/tolubinsky-kobasko.constants';
import { TOLUBINSKY_BUBBLE_GROWTH } from '../data/tolubinsky-bubble-growth.data';

/**
 * Tolubinsky nucleate Nusselt equation and Kobasko duration factors.
 */
export class TolubinskyKobasko {
  static bubbleGrowthRate(solute: string, massFraction: number): number | undefined {
    if (massFraction <= TOLUBINSKY_KOBASKO.BUBBLE_ROW_W_TOL) {
      return TOLUBINSKY_BUBBLE_GROWTH[0].wDoublePrime_m_s;
    }
    const row = TOLUBINSKY_BUBBLE_GROWTH.find((item) => (
      item.solute === solute
      && Math.abs(item.massFraction - massFraction) <= TOLUBINSKY_KOBASKO.BUBBLE_ROW_W_TOL
    ));
    return row?.wDoublePrime_m_s;
  }

  static capillaryLength(
    sigma: number,
    rhoL: number,
    rhoV: number,
    g = PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2,
  ): number | undefined {
    const denom = g * (rhoL - rhoV);
    if (!(sigma > 0) || !(denom > 0)) return undefined;
    return Math.sqrt(sigma / denom);
  }

  static nusselt(k: number, prandtl: number): number | undefined {
    if (!(k > 0) || !(prandtl > 0)) return undefined;
    return TOLUBINSKY_KOBASKO.NU_PREFACTOR
      * (k ** TOLUBINSKY_KOBASKO.K_EXPONENT)
      * (prandtl ** TOLUBINSKY_KOBASKO.PR_EXPONENT);
  }

  static alphaFromNu(nu: number, lambdaL: number, capillary: number): number | undefined {
    if (!(nu > 0) || !(lambdaL > 0) || !(capillary > 0)) return undefined;
    return (nu * lambdaL) / capillary;
  }

  static kFactor(heatFlux: number, latentHeat: number, rhoV: number, growth: number): number | undefined {
    const denom = latentHeat * rhoV * growth;
    if (!(heatFlux > 0) || !(denom > 0)) return undefined;
    return heatFlux / denom;
  }

  /** Closed-form α when wall superheat ΔT_s is given. */
  static alphaFromSuperheat(
    lambdaL: number,
    sigma: number,
    rhoL: number,
    rhoV: number,
    diffusivity: number,
    kinematicViscosity: number,
    latentHeat: number,
    growth: number,
    superheatK: number,
    g = PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2,
  ): number | undefined {
    const capillaryInv = (g * (rhoL - rhoV)) / sigma;
    if (!(capillaryInv > 0) || !(kinematicViscosity > 0) || !(superheatK > 0)) return undefined;
    const prTerm = (diffusivity / kinematicViscosity) ** TOLUBINSKY_KOBASKO.PRANDTL_RATIO_EXPONENT;
    const kTerm = (1 / (latentHeat * rhoV * growth)) ** TOLUBINSKY_KOBASKO.K_EXPONENT;
    const c = TOLUBINSKY_KOBASKO.NU_PREFACTOR * lambdaL * Math.sqrt(capillaryInv) * prTerm * kTerm;
    if (!Number.isFinite(c) || !(c > 0)) return undefined;
    return (c ** TOLUBINSKY_KOBASKO.ALPHA_PREFACTOR_EXPONENT)
      * (superheatK ** TOLUBINSKY_KOBASKO.ALPHA_SUPERHEAT_EXPONENT);
  }

  static duration(omega: number, formFactor: number, thicknessM: number, diffusivity: number): number | undefined {
    if (!(omega > 0) || !(formFactor > 0) || !(thicknessM > 0) || !(diffusivity > 0)) {
      return undefined;
    }
    return omega * formFactor * (thicknessM ** 2) / diffusivity;
  }

  static interpolateOmega(
    biot: number,
    rows: Array<{ Bi: number; omega: number }>,
  ): number | undefined {
    if (!(biot > 0) || rows.length === 0) return undefined;
    const sorted = [...rows].sort((left, right) => left.Bi - right.Bi);
    if (biot <= sorted[0].Bi) return sorted[0].omega;
    const last = sorted[sorted.length - 1];
    if (biot >= last.Bi) return last.omega;
    for (let i = 1; i < sorted.length; i += 1) {
      const left = sorted[i - 1];
      const right = sorted[i];
      if (biot > right.Bi) continue;
      const span = right.Bi - left.Bi;
      if (!(span > 0)) return left.omega;
      const t = (biot - left.Bi) / span;
      return left.omega + t * (right.omega - left.omega);
    }
    return last.omega;
  }
}
