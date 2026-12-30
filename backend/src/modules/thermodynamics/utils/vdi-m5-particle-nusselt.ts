import { VDI_M5_FLUIDIZED } from '../constants/vdi-m5-fluidized.constants';

/** VDI M5 fluid-to-particle Nu, eqs. (6a)–(7). Stateless. */
export class VdiM5ParticleNusselt {
  static nusselt(Re_t: number, Pr: number): number | undefined {
    if (!(Re_t > 0) || !(Pr > 0)) return undefined;
    const Nu_lam = VDI_M5_FLUIDIZED.sphereLamPrefactor * (Pr ** (1 / 3)) * Math.sqrt(Re_t);
    const Nu_turb = (VDI_M5_FLUIDIZED.sphereTurbPrefactor * (Re_t ** VDI_M5_FLUIDIZED.sphereTurbRePow) * Pr)
      / (1 + VDI_M5_FLUIDIZED.sphereTurbPrTerm * (Re_t ** VDI_M5_FLUIDIZED.sphereTurbReExponent)
        * (Pr ** (2 / 3) - 1));
    return 2 + Math.sqrt(Nu_lam ** 2 + Nu_turb ** 2);
  }

  static alpha(Nu: number, lambda: number, d_m: number): number | undefined {
    if (!(Nu > 0) || !(lambda > 0) || !(d_m > 0)) return undefined;
    return (Nu * lambda) / d_m;
  }
}
