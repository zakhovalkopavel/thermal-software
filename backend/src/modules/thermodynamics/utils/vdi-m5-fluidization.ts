import { VDI_M5_FLUIDIZED } from '../constants/vdi-m5-fluidized.constants';

/** VDI M5 fluidization limits and bed expansion. Stateless. */
export class VdiM5Fluidization {
  static archimedes(
    d_m: number, rho: number, rho_p: number, mu: number, g: number,
  ): number {
    return (g * d_m ** 3 * rho * (rho_p - rho)) / (mu ** 2);
  }

  static reynoldsMf(Ar: number, psi_mf: number): number {
    const solids = 1 - psi_mf;
    const inner = 1 + ((psi_mf ** 3) / (solids ** 2)) * (Ar / VDI_M5_FLUIDIZED.reMfArDivisor);
    return VDI_M5_FLUIDIZED.reMfPrefactor * solids * (Math.sqrt(inner) - 1);
  }

  static reynoldsT(Ar: number): number | undefined {
    if (!(Ar > 0) || !(Ar < VDI_M5_FLUIDIZED.reTArMax)) return undefined;
    const inner = Math.sqrt(1 + Math.sqrt(Ar) / 9) - 1;
    return VDI_M5_FLUIDIZED.reTPrefactor * inner ** 2;
  }

  static reynoldsTHetero(Ar: number): number {
    return Math.sqrt(VDI_M5_FLUIDIZED.reTHeteroFactor * Ar);
  }

  static velocity(Re: number, mu: number, rho: number, d_m: number): number {
    return (Re * mu) / (rho * d_m);
  }

  static reynolds(U: number, d_m: number, rho: number, mu: number): number {
    return (U * d_m * rho) / mu;
  }

  static expansionExponent(Re_mf: number, Re_t: number, psi_mf: number): number {
    return Math.log(Re_mf / Re_t) / Math.log(psi_mf);
  }

  static homogeneousVoidage(Re: number, Re_t: number, n: number): number {
    return (Re / Re_t) ** (1 / n);
  }

  static linearVoidage(U: number, U_mf: number, U_t: number, psi_mf: number): number {
    return psi_mf + (1 - psi_mf) * (U - U_mf) / (U_t - U_mf);
  }

  static gasTerminalReynolds(Ar: number): number | undefined {
    const homogeneous = VdiM5Fluidization.reynoldsT(Ar);
    if (homogeneous === undefined) return undefined;
    const hetero = VdiM5Fluidization.reynoldsTHetero(Ar);
    return hetero > homogeneous ? hetero : homogeneous;
  }
}
