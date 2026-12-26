import { VDI_G3_COIL as G3 } from '../constants/vdi-g3-coil.constants';

/**
 * VDI 2010 G3 helical-coil Nusselt number, printed pp. 709–711 (4), (12)–(16).
 * Stateless. Wall Prandtl and viscosity are required by (12)–(14).
 */
export class VdiG3Coil {
  static nusselt(
    re: number,
    pr: number,
    prWall: number | undefined,
    mu: number,
    muWall: number | undefined,
    tubeDiameter_m: number,
    coilDiameter_m: number,
  ): number {
    if (!(tubeDiameter_m > 0) || !(coilDiameter_m > 0)) {
      throw new Error('VDI G3 requires D and D_c.');
    }
    if (prWall === undefined || !(prWall > 0) || muWall === undefined || !(muWall > 0)) {
      throw new Error('VDI G3 requires T_surface_K for Pr_w and η_w.');
    }
    const curvature = tubeDiameter_m / coilDiameter_m;
    const reCrit = VdiG3Coil.criticalReynolds(curvature);
    if (re <= reCrit) return VdiG3Coil.laminar(re, pr, prWall, curvature);
    if (re > G3.TURBULENT_RE_MIN) return VdiG3Coil.turbulent(re, pr, prWall, mu, muWall, curvature);
    const gamma = (G3.TURBULENT_RE_MIN - re) / (G3.TURBULENT_RE_MIN - reCrit);
    const nuL = VdiG3Coil.laminar(reCrit, pr, prWall, curvature);
    const nuT = VdiG3Coil.turbulent(G3.TURBULENT_RE_MIN, pr, prWall, mu, muWall, curvature);
    return gamma * nuL + (1 - gamma) * nuT;
  }

  static criticalReynolds(curvature: number): number {
    return G3.STRAIGHT_CRITICAL_RE * (1 + G3.CRITICAL_CURVATURE_PREFACTOR
      * (curvature ** G3.CRITICAL_CURVATURE_EXPONENT));
  }

  private static laminar(re: number, pr: number, prWall: number, curvature: number): number {
    const m = G3.LAMINAR_M0 + G3.LAMINAR_M_CURVATURE * (curvature ** G3.LAMINAR_M_EXPONENT);
    return G3.LAMINAR_FULLY_DEVELOPED
      + G3.LAMINAR_PREFACTOR * (1 + G3.LAMINAR_CURVATURE_PREFACTOR * (curvature ** G3.LAMINAR_CURVATURE_EXPONENT))
        * (re ** m) * (pr ** (1 / 3)) * ((pr / prWall) ** G3.PRANDTL_RATIO_EXPONENT);
  }

  private static turbulent(
    re: number,
    pr: number,
    prWall: number,
    mu: number,
    muWall: number,
    curvature: number,
  ): number {
    const xi = (G3.BLASIUS / (re ** G3.BLASIUS_EXPONENT) + G3.CURVATURE_FRICTION * (curvature ** G3.CURVATURE_FRICTION_EXPONENT))
      * ((muWall / mu) ** G3.VISCOSITY_RATIO_EXPONENT);
    return ((xi / 8) * re * pr)
      / (1 + G3.GNIELINSKI_DENOM * Math.sqrt(xi / 8) * (pr ** (2 / 3) - 1))
      * ((pr / prWall) ** G3.PRANDTL_RATIO_EXPONENT);
  }
}
