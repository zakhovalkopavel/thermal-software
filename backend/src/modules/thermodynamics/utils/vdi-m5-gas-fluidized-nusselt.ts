import { brentq } from '../../../common/utils/root-finding';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { VDI_M5_FLUIDIZED } from '../constants/vdi-m5-fluidized.constants';
import { VDI_M5_ACCOMMODATION_CA } from '../constants/vdi-m5-accommodation-ca.constants';
import { FluidizedBedProps } from '../types/fluidized-bed-props.type';
import { VdiM5Fluidization } from './vdi-m5-fluidization';

/** VDI M5 gas-fluidized wall Nu, eqs. (19)–(26). Stateless. */
export class VdiM5GasFluidizedNusselt {
  static nusselt(props: FluidizedBedProps): number | undefined {
    const alpha = VdiM5GasFluidizedNusselt.alpha(props);
    if (alpha === undefined || !(props.lambda_g > 0) || !(props.d_p_m > 0)) return undefined;
    return (alpha * props.d_p_m) / props.lambda_g;
  }

  static alpha(props: FluidizedBedProps): number | undefined {
    if (props.liquid) return undefined;
    const particle = VdiM5GasFluidizedNusselt.particleAlpha(props, props.voidage);
    const gas = VdiM5GasFluidizedNusselt.gasAlpha(props);
    if (particle === undefined || gas === undefined) return undefined;
    const radiation = VdiM5GasFluidizedNusselt.radiationAlpha(props) ?? 0;
    return particle + gas + radiation;
  }

  static radiationSkippedReason(props: FluidizedBedProps): string | undefined {
    if (props.emissivity !== undefined && props.emissivity > 0 && props.emissivity <= 1) {
      return undefined;
    }
    return 'M5 radiation α_R omitted: emissivity and bed temperature were not both supplied.';
  }

  static accommodationConstant(fluid?: string, compoundId?: string, supplied?: number): number | undefined {
    if (supplied !== undefined && (supplied > 0 || supplied === Number.POSITIVE_INFINITY)) return supplied;
    const key = (fluid ?? compoundId ?? '') as keyof typeof VDI_M5_ACCOMMODATION_CA;
    return VDI_M5_ACCOMMODATION_CA[key];
  }

  static particleAlpha(props: FluidizedBedProps, psi: number): number | undefined {
    const NuP = VdiM5GasFluidizedNusselt.particleNusselt(props, psi);
    if (NuP === undefined) return undefined;
    return (NuP * props.lambda_g) / props.d_p_m;
  }

  static gasAlpha(props: FluidizedBedProps): number | undefined {
    const Ar = VdiM5Fluidization.archimedes(
      props.d_p_m, props.rho_g, props.rho_p, props.mu_g, props.g_m_s2,
    );
    const Pr = (props.mu_g * props.Cp_g) / props.lambda_g;
    if (!(Ar > 0) || !(Pr > 0)) return undefined;
    const NuG = VDI_M5_FLUIDIZED.gasNuPrefactor * (Pr ** (1 / 3)) * Math.sqrt(Ar);
    return (NuG * props.lambda_g) / props.d_p_m;
  }

  static radiationAlpha(props: FluidizedBedProps): number | undefined {
    if (VdiM5GasFluidizedNusselt.radiationSkippedReason(props)) return undefined;
    const Tm = props.T_surface_K !== undefined
      ? 0.5 * (props.T_surface_K + props.T_K)
      : props.T_K;
    return VDI_M5_FLUIDIZED.radiationFactor * props.emissivity!
      * PHYSICAL_CONSTANTS.STEFAN_BOLTZMANN_W_M2K4 * (Tm ** 3);
  }

  static psiOpt(props: FluidizedBedProps): number | undefined {
    const lo = props.alpha_mf + VDI_M5_FLUIDIZED.psiOptBracketPad;
    const hi = 1 - VDI_M5_FLUIDIZED.psiOptBracketPad;
    const f = (psi: number) => VdiM5GasFluidizedNusselt.psiOptResidual(props, psi);
    const fLo = f(lo);
    const fHi = f(hi);
    if (!Number.isFinite(fLo) || !Number.isFinite(fHi) || fLo * fHi > 0) {
      return fLo > 0 ? hi : lo;
    }
    return brentq(f, lo, hi).root;
  }

  private static particleNusselt(props: FluidizedBedProps, psi: number): number | undefined {
    if (!(psi > props.alpha_mf) || !(psi < 1)) return 0;
    const Z = VdiM5GasFluidizedNusselt.zFactor(props, psi);
    const NuWP = VdiM5GasFluidizedNusselt.wallParticleNusselt(props, Z);
    if (Z === undefined || NuWP === undefined || !(Z > 0)) return undefined;
    const N = NuWP / (VDI_M5_FLUIDIZED.ck * Z);
    return (1 - psi) * Z * (1 - Math.exp(-N));
  }

  private static zFactor(props: FluidizedBedProps, psi: number): number | undefined {
    const gap = psi - props.alpha_mf;
    const solids = (1 - props.alpha_mf) * (1 - psi);
    if (!(gap > 0) || !(solids > 0) || !(props.lambda_g > 0)) return undefined;
    return (1 / 6) * (props.rho_p * props.Cp_p) / props.lambda_g
      * Math.sqrt((props.g_m_s2 * props.d_p_m ** 3 * gap) / (5 * solids));
  }

  private static wallParticleNusselt(props: FluidizedBedProps, Z: number): number | undefined {
    const ell = VdiM5GasFluidizedNusselt.modifiedMeanFreePath(props);
    if (ell === undefined || !(props.lambda_p > 0)) return undefined;
    const ratio = (2 * ell) / props.d_p_m;
    const NuMax = 4 * ((1 + ratio) * Math.log(1 + 1 / ratio) - 1);
    const resist = 1 / NuMax + (props.lambda_g / props.lambda_p)
      / (4 * (1 + Math.sqrt((3 * VDI_M5_FLUIDIZED.ck / props.lambda_p)
        * (props.lambda_g / props.lambda_p) * Z)));
    return 1 / resist;
  }

  private static modifiedMeanFreePath(props: FluidizedBedProps): number | undefined {
    const lambdaFree = VdiM5GasFluidizedNusselt.meanFreePath(props);
    const gamma = VdiM5GasFluidizedNusselt.accommodation(props);
    if (lambdaFree === undefined || gamma === undefined || !(gamma > 0) || !(gamma < 1)) {
      return undefined;
    }
    return 2 * lambdaFree * (2 / gamma - 1);
  }

  private static meanFreePath(props: FluidizedBedProps): number | undefined {
    const M = props.molarMass_kg_mol;
    const C_A = props.C_A;
    if (M === undefined || !(M > 0) || C_A === undefined || !(props.P_Pa > 0)) return undefined;
    const R = PHYSICAL_CONSTANTS.GAS_CONSTANT_J_MOLK;
    const speed = Math.sqrt((2 * Math.PI * R * props.T_K) / M);
    const denom = props.P_Pa * (2 * props.Cp_g - R / M);
    if (!(denom > 0) || !(props.lambda_g > 0)) return undefined;
    return speed * props.lambda_g / denom;
  }

  private static accommodation(props: FluidizedBedProps): number | undefined {
    const C_A = props.C_A;
    if (C_A === undefined) return undefined;
    if (!Number.isFinite(C_A)) return VDI_M5_FLUIDIZED.hydrogenGamma;
    const lg = VDI_M5_FLUIDIZED.accommodationLgOffset
      - (VDI_M5_FLUIDIZED.accommodationTRef_K / props.T_K + 1) / C_A;
    const inv = 10 ** lg + 1;
    return 1 / inv;
  }

  private static psiOptResidual(props: FluidizedBedProps, psi: number): number {
    const Z = VdiM5GasFluidizedNusselt.zFactor(props, psi) ?? 0;
    const NuWP = VdiM5GasFluidizedNusselt.wallParticleNusselt(props, Z) ?? 0;
    const N = Z > 0 ? NuWP / (VDI_M5_FLUIDIZED.ck * Z) : 0;
    const nTerm = N > 1e-12 ? N / (Math.exp(N) - 1) : 1;
    const left = (psi - props.alpha_mf) / (1 - props.alpha_mf);
    const right = 0.5 * (1 - nTerm);
    return left - right;
  }
}
