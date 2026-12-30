import { CorrelationName } from '../enums/correlation-name.enum';
import { POOL_BOILING } from '../constants/pool-boiling.constants';
import { PoolBoilingProps } from '../types/pool-boiling-props.type';
import { GorenfloPool } from './gorenflo-pool';
import { StephanAbdelsalam } from './stephan-abdelsalam';

/**
 * Nucleate pool-boiling heat-transfer coefficients for a given wall superheat.
 * Stateless. Each method returns α [W/(m²·K)] or undefined when inputs are invalid.
 */
export class PoolBoilingCorrelations {
  static alpha(corr: CorrelationName, props: PoolBoilingProps): number | undefined {
    switch (corr) {
      case CorrelationName.Rohsenow:
        return PoolBoilingCorrelations.rohsenow(props);
      case CorrelationName.TolubinskyKobasko:
        return PoolBoilingCorrelations.tolubinsky(props);
      case CorrelationName.Cooper:
        return PoolBoilingCorrelations.cooper(props);
      case CorrelationName.StephanAbdelsalam:
        return StephanAbdelsalam.alpha(props);
      case CorrelationName.GorenfloPool:
        return GorenfloPool.alpha(props);
      default:
        return undefined;
    }
  }

  static nusselt(alpha: number, props: PoolBoilingProps): number | undefined {
    if (!(alpha > 0) || !(props.capillaryLength_m > 0) || !(props.lambda_l > 0)) return undefined;
    return (alpha * props.capillaryLength_m) / props.lambda_l;
  }

  /** Incropera (10.5): q from ΔT, then α = q / ΔT. */
  static rohsenow(props: PoolBoilingProps): number | undefined {
    const { mu_l, h_fg, g_m_s2, rho_l, rho_v, sigma, Cp_l, deltaT_K, Csf, n } = props;
    const buoyancy = (g_m_s2 * (rho_l - rho_v)) / sigma;
    const pr = (mu_l * Cp_l) / props.lambda_l;
    if (!(buoyancy > 0) || !(pr > 0) || !(Csf > 0) || !(deltaT_K > 0) || !(h_fg > 0)) return undefined;
    const q = mu_l * h_fg * Math.sqrt(buoyancy)
      * ((Cp_l * deltaT_K) / (Csf * h_fg * (pr ** n))) ** 3;
    return PoolBoilingCorrelations.fromFlux(q, deltaT_K);
  }

  /** Tolubinsky closed form for given superheat, water W'' = 0.155 m/s. */
  static tolubinsky(props: PoolBoilingProps): number | undefined {
    const a_l = props.lambda_l / (props.rho_l * props.Cp_l);
    const nu = props.mu_l / props.rho_l;
    const capillaryInv = (props.g_m_s2 * (props.rho_l - props.rho_v)) / props.sigma;
    if (!(capillaryInv > 0) || !(nu > 0) || !(props.deltaT_K > 0)) return undefined;
    const prTerm = (a_l / nu) ** POOL_BOILING.tolubinskyPrandtlRatioExponent;
    const kTerm = (1 / (props.h_fg * props.rho_v * POOL_BOILING.tolubinskyWaterGrowth_m_s))
      ** POOL_BOILING.tolubinskyKExponent;
    const c = POOL_BOILING.tolubinskyNuPrefactor * props.lambda_l * Math.sqrt(capillaryInv) * prTerm * kTerm;
    if (!Number.isFinite(c) || !(c > 0)) return undefined;
    return (c ** POOL_BOILING.tolubinskyAlphaPrefactorExponent)
      * (props.deltaT_K ** POOL_BOILING.tolubinskyAlphaSuperheatExponent);
  }

  /** Cooper (8). Given ΔT: α = [C ΔT^0.67]^(1/0.33). */
  static cooper(props: PoolBoilingProps): number | undefined {
    const pr = props.P_Pa / props.Pc_Pa;
    if (!(pr > 0) || !(pr < 1) || !(props.Rp_um > 0) || !(props.Mr_kg_mol > 0)) return undefined;
    const molarMass = props.Mr_kg_mol * POOL_BOILING.molarMassGPerKg;
    const prefactor = props.copperCylinder
      ? POOL_BOILING.cooperCopperCylinderPrefactor
      : POOL_BOILING.cooperPrefactor;
    const rpTerm = pr ** (
      POOL_BOILING.cooperRpLogCoeff - POOL_BOILING.cooperRpLogSlope * Math.log10(props.Rp_um)
    );
    const logTerm = (-Math.log10(pr)) ** POOL_BOILING.cooperLogPrExponent;
    const massTerm = molarMass ** POOL_BOILING.cooperMolarMassExponent;
    const c = prefactor * rpTerm * logTerm * massTerm;
    return PoolBoilingCorrelations.fromPowerLaw(c, POOL_BOILING.cooperFluxExponent, props.deltaT_K);
  }

  /** Kept for existing specs. Water eq. (6) stays the Auto class. */
  static stephanAbdelsalam(props: PoolBoilingProps): number | undefined {
    return StephanAbdelsalam.alpha(props);
  }

  /** VDI H2 eqs. (5)–(7b), (9c). Water uses Table 1 α0,exp unless overridden. */
  static gorenflo(props: PoolBoilingProps): number | undefined {
    return GorenfloPool.alpha(props);
  }

  static capillaryLength(sigma: number, rhoL: number, rhoV: number, g: number): number | undefined {
    const denom = g * (rhoL - rhoV);
    if (!(sigma > 0) || !(denom > 0)) return undefined;
    return Math.sqrt(sigma / denom);
  }

  private static fromFlux(q: number, deltaT: number): number | undefined {
    if (!(q > 0) || !(deltaT > 0)) return undefined;
    const alpha = q / deltaT;
    return Number.isFinite(alpha) ? alpha : undefined;
  }

  /** α = C q^m and q = α ΔT  →  α = (C ΔT^m)^{1/(1-m)}. */
  private static fromPowerLaw(c: number, m: number, deltaT: number): number | undefined {
    if (!(c > 0) || !(m > 0) || !(m < 1) || !(deltaT > 0)) return undefined;
    const alpha = (c * (deltaT ** m)) ** (1 / (1 - m));
    return Number.isFinite(alpha) && alpha > 0 ? alpha : undefined;
  }
}
