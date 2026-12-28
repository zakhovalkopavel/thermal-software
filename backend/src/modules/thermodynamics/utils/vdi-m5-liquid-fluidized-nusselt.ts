import { VDI_M5_FLUIDIZED } from '../constants/vdi-m5-fluidized.constants';
import { FluidizedBedProps } from '../types/fluidized-bed-props.type';
import { VdiM5Fluidization } from './vdi-m5-fluidization';

/** VDI M5 liquid-fluidized wall Nu, eqs. (31)–(35). Stateless. */
export class VdiM5LiquidFluidizedNusselt {
  static nusselt(props: FluidizedBedProps): number | undefined {
    if (!props.liquid) return undefined;
    const Pr = (props.mu_g * props.Cp_g) / props.lambda_g;
    if (!(Pr > VDI_M5_FLUIDIZED.liquidPrMin) || !(Pr < VDI_M5_FLUIDIZED.liquidPrMax)) {
      return undefined;
    }
    const Re = VdiM5Fluidization.reynolds(props.U_m_s, props.d_p_m, props.rho_g, props.mu_g);
    const psi = props.voidage;
    if (!(psi > props.alpha_mf) || !(psi < 1) || !(Re > 0)) return undefined;
    return VDI_M5_FLUIDIZED.liquidC
      * (Re ** VDI_M5_FLUIDIZED.liquidA)
      * (Pr ** VDI_M5_FLUIDIZED.liquidB)
      * ((1 - psi) ** (1 - VDI_M5_FLUIDIZED.liquidA))
      * (psi ** -1);
  }

  static maxNusselt(props: FluidizedBedProps): number | undefined {
    const packed = VdiM5LiquidFluidizedNusselt.optimum(props);
    if (!packed) return undefined;
    return VdiM5LiquidFluidizedNusselt.nusselt({ ...props, voidage: packed.psiOpt, U_m_s: packed.U_opt });
  }

  static optimum(props: FluidizedBedProps): { psiOpt: number; n: number; U_opt: number } | undefined {
    const Ar = VdiM5Fluidization.archimedes(
      props.d_p_m, props.rho_g, props.rho_p, props.mu_g, props.g_m_s2,
    );
    const Re_mf = VdiM5Fluidization.reynoldsMf(Ar, props.alpha_mf);
    const Re_t = VdiM5Fluidization.reynoldsT(Ar);
    if (Re_t === undefined) return undefined;
    const n = VdiM5Fluidization.expansionExponent(Re_mf, Re_t, props.alpha_mf);
    const psiOpt = (n - 1 / VDI_M5_FLUIDIZED.liquidA) / (n - 1);
    const Re_opt = Re_t * (psiOpt ** n);
    const U_opt = VdiM5Fluidization.velocity(Re_opt, props.mu_g, props.rho_g, props.d_p_m);
    return { psiOpt, n, U_opt };
  }
}
