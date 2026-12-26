import { POOL_BOILING } from '../constants/pool-boiling.constants';
import { STEPHAN_CLASSES } from '../constants/stephan-classes.constants';
import { StephanFluidClass } from '../enums/stephan-fluid-class.enum';
import { PoolBoilingProps } from '../types/pool-boiling-props.type';

/**
 * Stephan–Abdelsalam 1980 class Nu, printed p. 82 eqs. (6)–(10).
 * Water Auto stays (6). Unknown non-water class uses (10).
 * X3 and X4 use the 1980 kJ nomenclature. Stateless.
 */
export class StephanAbdelsalam {
  static alpha(props: PoolBoilingProps): number | undefined {
    const fluidClass = StephanAbdelsalam.resolveClass(props);
    const pr = props.P_Pa / props.Pc_Pa;
    if (!StephanAbdelsalam.inPressureRange(fluidClass, pr)) return undefined;
    const d = StephanAbdelsalam.diameter(props, fluidClass);
    if (d === undefined) return undefined;
    const a_l = props.lambda_l / (props.rho_l * props.Cp_l);
    if (!(a_l > 0) || !(props.lambda_l > 0) || !(props.T_sat_K > 0)) return undefined;
    const unitNu = StephanAbdelsalam.unitFluxNusselt(props, fluidClass, d, a_l);
    if (unitNu === undefined || !(unitNu > 0)) return undefined;
    const exponent = StephanAbdelsalam.fluxExponent(fluidClass);
    const c = (unitNu * props.lambda_l) / d;
    const alpha = StephanAbdelsalam.fromPowerLaw(c, exponent, props.deltaT_K);
    if (alpha === undefined) return undefined;
    const rp = props.Rp_um / POOL_BOILING.roughnessDefault_um;
    if (!(rp > 0)) return undefined;
    return alpha * (rp ** POOL_BOILING.stephanRpExponent);
  }

  private static resolveClass(props: PoolBoilingProps): StephanFluidClass {
    if (props.stephanClass !== undefined) return props.stephanClass;
    return props.isWater ? StephanFluidClass.Water : StephanFluidClass.General;
  }

  private static inPressureRange(fluidClass: StephanFluidClass, pr: number): boolean {
    switch (fluidClass) {
      case StephanFluidClass.Water:
        return pr >= POOL_BOILING.stephanWaterPrMin && pr <= POOL_BOILING.stephanWaterPrMax;
      case StephanFluidClass.Hydrocarbon:
        return pr >= STEPHAN_CLASSES.hydrocarbonPrMin && pr <= STEPHAN_CLASSES.hydrocarbonPrMax;
      case StephanFluidClass.Cryogen:
        return pr >= STEPHAN_CLASSES.cryogenPrMin && pr <= STEPHAN_CLASSES.cryogenPrMax;
      case StephanFluidClass.Refrigerant:
        return pr >= STEPHAN_CLASSES.refrigerantPrMin && pr <= STEPHAN_CLASSES.refrigerantPrMax;
      default:
        return pr >= STEPHAN_CLASSES.generalPrMin && pr <= STEPHAN_CLASSES.generalPrMax;
    }
  }

  private static fluxExponent(fluidClass: StephanFluidClass): number {
    switch (fluidClass) {
      case StephanFluidClass.Water: return POOL_BOILING.stephanWaterX1;
      case StephanFluidClass.Hydrocarbon: return STEPHAN_CLASSES.hydrocarbonX1;
      case StephanFluidClass.Cryogen: return STEPHAN_CLASSES.cryogenX1;
      case StephanFluidClass.Refrigerant: return STEPHAN_CLASSES.refrigerantX1;
      default: return STEPHAN_CLASSES.generalX1;
    }
  }

  private static contactAngle(fluidClass: StephanFluidClass): number {
    switch (fluidClass) {
      case StephanFluidClass.Water: return POOL_BOILING.stephanWaterContactAngle_deg;
      case StephanFluidClass.Hydrocarbon: return STEPHAN_CLASSES.hydrocarbonContactAngle_deg;
      case StephanFluidClass.Cryogen: return STEPHAN_CLASSES.cryogenContactAngle_deg;
      case StephanFluidClass.Refrigerant: return STEPHAN_CLASSES.refrigerantContactAngle_deg;
      default: return STEPHAN_CLASSES.generalContactAngle_deg;
    }
  }

  private static diameter(props: PoolBoilingProps, fluidClass: StephanFluidClass): number | undefined {
    const laplace = (2 * props.sigma) / (props.g_m_s2 * (props.rho_l - props.rho_v));
    if (!(laplace > 0)) return undefined;
    const b = Math.sqrt(laplace);
    const d = POOL_BOILING.stephanBreakOffPrefactor * StephanAbdelsalam.contactAngle(fluidClass) * b;
    return d > 0 ? d : undefined;
  }

  private static unitFluxNusselt(
    props: PoolBoilingProps,
    fluidClass: StephanFluidClass,
    d: number,
    a_l: number,
  ): number | undefined {
    const groups = StephanAbdelsalam.groups(props, d, a_l);
    if (groups === undefined) return undefined;
    const { x1, x2, x3, x4, x5, x6, x9, x13 } = groups;
    switch (fluidClass) {
      case StephanFluidClass.Water:
        return POOL_BOILING.stephanWaterPrefactor
          * (x1 ** POOL_BOILING.stephanWaterX1)
          * (x4 ** POOL_BOILING.stephanWaterX4)
          * (x3 ** POOL_BOILING.stephanWaterX3)
          * (x13 ** POOL_BOILING.stephanWaterX13);
      case StephanFluidClass.Hydrocarbon:
        return STEPHAN_CLASSES.hydrocarbonPrefactor
          * (((x5 ** STEPHAN_CLASSES.hydrocarbonX5) * x1) ** STEPHAN_CLASSES.hydrocarbonX1)
          * (x13 ** STEPHAN_CLASSES.hydrocarbonX13)
          * (x4 ** STEPHAN_CLASSES.hydrocarbonX4);
      case StephanFluidClass.Cryogen:
        if (x9 === undefined) return undefined;
        return STEPHAN_CLASSES.cryogenPrefactor
          * (x1 ** STEPHAN_CLASSES.cryogenX1)
          * (x9 ** STEPHAN_CLASSES.cryogenX9)
          * (x5 ** STEPHAN_CLASSES.cryogenX5)
          * (x3 ** STEPHAN_CLASSES.cryogenX3)
          * (x4 ** STEPHAN_CLASSES.cryogenX4);
      case StephanFluidClass.Refrigerant:
        return STEPHAN_CLASSES.refrigerantPrefactor
          * (x1 ** STEPHAN_CLASSES.refrigerantX1)
          * (x5 ** STEPHAN_CLASSES.refrigerantX5)
          * (x6 ** STEPHAN_CLASSES.refrigerantX6);
      default:
        return STEPHAN_CLASSES.generalPrefactor
          * (x1 ** STEPHAN_CLASSES.generalX1)
          * (x5 ** STEPHAN_CLASSES.generalX5)
          * (x4 ** STEPHAN_CLASSES.generalX4)
          * (x13 ** STEPHAN_CLASSES.generalX13)
          * (x2 ** STEPHAN_CLASSES.generalX2);
    }
  }

  private static groups(
    props: PoolBoilingProps,
    d: number,
    a_l: number,
  ): {
    x1: number; x2: number; x3: number; x4: number;
    x5: number; x6: number; x9?: number; x13: number;
  } | undefined {
    const cpKilo = props.Cp_l / POOL_BOILING.stephanSiToKilo;
    const latentKilo = props.h_fg / POOL_BOILING.stephanSiToKilo;
    const x1 = d / (props.lambda_l * props.T_sat_K);
    const x2 = (a_l * a_l * props.rho_l) / (props.sigma * d);
    const x3 = (cpKilo * props.T_sat_K * d * d) / (a_l * a_l);
    const x4 = (latentKilo * d * d) / (a_l * a_l);
    const x5 = props.rho_v / props.rho_l;
    const nu = props.mu_l / props.rho_l;
    const x6 = nu / d;
    const x13 = (props.rho_l - props.rho_v) / props.rho_l;
    if (!(x1 > 0) || !(x2 > 0) || !(x3 > 0) || !(x4 > 0) || !(x5 > 0) || !(x6 > 0) || !(x13 > 0)) {
      return undefined;
    }
    const x9 = StephanAbdelsalam.wallGroup(props);
    return { x1, x2, x3, x4, x5, x6, x9, x13 };
  }

  private static wallGroup(props: PoolBoilingProps): number | undefined {
    const lambda = props.wallLambda_W_mK;
    const rho = props.wallRho_kg_m3;
    const cp = props.wallCp_J_kgK;
    if (!(lambda !== undefined && lambda > 0)
      || !(rho !== undefined && rho > 0)
      || !(cp !== undefined && cp > 0)) {
      return undefined;
    }
    const wall = rho * cp * lambda;
    const liquid = props.rho_l * props.Cp_l * props.lambda_l;
    if (!(wall > 0) || !(liquid > 0)) return undefined;
    return wall / liquid;
  }

  private static fromPowerLaw(c: number, m: number, deltaT: number): number | undefined {
    if (!(c > 0) || !(m > 0) || !(m < 1) || !(deltaT > 0)) return undefined;
    const alpha = (c * (deltaT ** m)) ** (1 / (1 - m));
    return Number.isFinite(alpha) && alpha > 0 ? alpha : undefined;
  }
}
