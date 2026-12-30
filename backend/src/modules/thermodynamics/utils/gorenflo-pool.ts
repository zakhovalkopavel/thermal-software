import { GORENFLO_COPPER_REFERENCE } from '../data/gorenflo-copper-reference.data';
import { GORENFLO_POOL } from '../constants/gorenflo-pool.constants';
import { PoolBoilingProps } from '../types/pool-boiling-props.type';

/**
 * VDI 2010 H2 Gorenflo pool-boiling coefficient, printed pp. 761–770 (5)–(9c).
 * Water keeps Table 1 exponents. Other fluids use (6a) and (7a) and need α0.
 * Stateless.
 */
export class GorenfloPool {
  static alpha(props: PoolBoilingProps): number | undefined {
    const pStar = props.P_Pa / props.Pc_Pa;
    const alpha0 = props.alpha0_W_m2K;
    if (!(pStar > 0) || !(pStar < 1) || alpha0 === undefined || !(alpha0 > 0) || !(props.deltaT_K > 0)) {
      return undefined;
    }
    const n = props.isWater
      ? GORENFLO_POOL.waterN0 - GORENFLO_POOL.waterNSlope * (pStar ** GORENFLO_POOL.waterNPExponent)
      : GORENFLO_POOL.otherN0 - GORENFLO_POOL.otherNSlope * (pStar ** GORENFLO_POOL.otherNPExponent);
    const fp = props.isWater
      ? GORENFLO_POOL.waterFpA * (pStar ** GORENFLO_POOL.waterFpAExponent)
        + GORENFLO_POOL.waterFpB * (pStar ** 2)
        + (GORENFLO_POOL.waterFpC * (pStar ** 2)) / (1 - pStar ** 2)
      : GORENFLO_POOL.otherFpA * (pStar ** GORENFLO_POOL.otherFpAExponent)
        + GORENFLO_POOL.otherFpB * pStar
        + (GORENFLO_POOL.otherFpC * pStar) / (1 - pStar);
    const fw = GorenfloPool.wallFactor(props);
    if (!(n < 1) || !(fp > 0) || !(fw > 0)) return undefined;
    const factor = alpha0 * fp * fw;
    const scaled = (props.deltaT_K / GORENFLO_POOL.q0_W_m2) ** n;
    return (factor * scaled) ** (1 / (1 - n));
  }

  static wallFactor(props: PoolBoilingProps): number {
    const roughness = (props.Ra_um / GORENFLO_POOL.ra0_um) ** GORENFLO_POOL.wallRoughnessExponent;
    return roughness * GorenfloPool.materialFactor(props);
  }

  private static materialFactor(props: PoolBoilingProps): number {
    const lambda = props.wallLambda_W_mK;
    const rho = props.wallRho_kg_m3;
    const cp = props.wallCp_J_kgK;
    if (!(lambda !== undefined && lambda > 0)
      || !(rho !== undefined && rho > 0)
      || !(cp !== undefined && cp > 0)) {
      return 1;
    }
    const inertia = lambda * rho * cp;
    const copperB = GORENFLO_COPPER_REFERENCE.copperEffusivity_kW_s05_m2K
      * GORENFLO_COPPER_REFERENCE.kiloToSi;
    const copperInertia = copperB * copperB;
    return (inertia / copperInertia) ** GORENFLO_POOL.wallMaterialExponent;
  }
}
