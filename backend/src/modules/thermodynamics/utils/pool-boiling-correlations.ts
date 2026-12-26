import { CorrelationName } from '../enums/correlation-name.enum';
import { GORENFLO_POOL } from '../constants/gorenflo-pool.constants';
import { POOL_BOILING } from '../constants/pool-boiling.constants';
import { PoolBoilingProps } from '../types/pool-boiling-props.type';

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
        return PoolBoilingCorrelations.stephanAbdelsalam(props);
      case CorrelationName.GorenfloPool:
        return PoolBoilingCorrelations.gorenflo(props);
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

  /**
   * Stephan–Abdelsalam water eq. (6), d = 0.146 β b, β = 45°.
   * X3 and X4 use the 1980 nomenclature kJ units; a' stays SI.
   */
  static stephanAbdelsalam(props: PoolBoilingProps): number | undefined {
    const pr = props.P_Pa / props.Pc_Pa;
    if (!(pr >= POOL_BOILING.stephanWaterPrMin) || !(pr <= POOL_BOILING.stephanWaterPrMax)) {
      return undefined;
    }
    const d = PoolBoilingCorrelations.stephanDiameter(props);
    if (d === undefined) return undefined;
    const a_l = props.lambda_l / (props.rho_l * props.Cp_l);
    if (!(a_l > 0)) return undefined;
    const cpKilo = props.Cp_l / POOL_BOILING.stephanSiToKilo;
    const latentKilo = props.h_fg / POOL_BOILING.stephanSiToKilo;
    const x3 = (cpKilo * props.T_sat_K * d * d) / (a_l * a_l);
    const x4 = (latentKilo * d * d) / (a_l * a_l);
    const x13 = (props.rho_l - props.rho_v) / props.rho_l;
    if (!(x3 > 0) || !(x4 > 0) || !(x13 > 0)) return undefined;
    const unitFluxNu = POOL_BOILING.stephanWaterPrefactor
      * ((d / (props.lambda_l * props.T_sat_K)) ** POOL_BOILING.stephanWaterX1)
      * (x4 ** POOL_BOILING.stephanWaterX4)
      * (x3 ** POOL_BOILING.stephanWaterX3)
      * (x13 ** POOL_BOILING.stephanWaterX13);
    const c = (unitFluxNu * props.lambda_l) / d;
    const alpha = PoolBoilingCorrelations.fromPowerLaw(c, POOL_BOILING.stephanWaterX1, props.deltaT_K);
    if (alpha === undefined) return undefined;
    const rp = props.Rp_um / POOL_BOILING.roughnessDefault_um;
    if (!(rp > 0)) return undefined;
    return alpha * (rp ** POOL_BOILING.stephanRpExponent);
  }

  /** VDI H2 eqs. (5)–(7b), (9c). Water uses Table 1 α0,exp unless overridden. */
  static gorenflo(props: PoolBoilingProps): number | undefined {
    const pStar = props.P_Pa / props.Pc_Pa;
    const alpha0 = props.alpha0_W_m2K;
    if (!(pStar > 0) || !(pStar < 1) || alpha0 === undefined || !(alpha0 > 0) || !(props.deltaT_K > 0)) {
      return undefined;
    }
    const n = GORENFLO_POOL.waterN0 - GORENFLO_POOL.waterNSlope * (pStar ** GORENFLO_POOL.waterNPExponent);
    const fp = GORENFLO_POOL.waterFpA * (pStar ** GORENFLO_POOL.waterFpAExponent)
      + GORENFLO_POOL.waterFpB * (pStar ** 2)
      + (GORENFLO_POOL.waterFpC * (pStar ** 2)) / (1 - pStar ** 2);
    const fw = (props.Ra_um / GORENFLO_POOL.ra0_um) ** GORENFLO_POOL.wallRoughnessExponent;
    if (!(n < 1) || !(fp > 0) || !(fw > 0)) return undefined;
    const factor = alpha0 * fp * fw;
    const scaled = (props.deltaT_K / GORENFLO_POOL.q0_W_m2) ** n;
    return (factor * scaled) ** (1 / (1 - n));
  }

  static capillaryLength(sigma: number, rhoL: number, rhoV: number, g: number): number | undefined {
    const denom = g * (rhoL - rhoV);
    if (!(sigma > 0) || !(denom > 0)) return undefined;
    return Math.sqrt(sigma / denom);
  }

  private static stephanDiameter(props: PoolBoilingProps): number | undefined {
    const laplace = (2 * props.sigma) / (props.g_m_s2 * (props.rho_l - props.rho_v));
    if (!(laplace > 0)) return undefined;
    const b = Math.sqrt(laplace);
    const d = POOL_BOILING.stephanBreakOffPrefactor * POOL_BOILING.stephanWaterContactAngle_deg * b;
    return d > 0 ? d : undefined;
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
