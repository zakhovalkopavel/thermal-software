import { FluidizedBedRegime } from '../enums/fluidized-bed-regime.enum';
import { FluidizedBedProps } from '../types/fluidized-bed-props.type';
import { FluidizedBedResult } from '../types/fluidized-bed-result.type';
import { VDI_M5_FLUIDIZED } from '../constants/vdi-m5-fluidized.constants';
import { VdiM5Fluidization } from './vdi-m5-fluidization';
import { VdiM5GasFluidizedNusselt } from './vdi-m5-gas-fluidized-nusselt';
import { VdiM5ParticleNusselt } from './vdi-m5-particle-nusselt';

/** Builds the fluidized-bed result pack from resolved props and wall h. Stateless. */
export class FluidizedBedPack {
  static from(props: FluidizedBedProps, h_wall_W_m2K: number): FluidizedBedResult | undefined {
    const h_particle = FluidizedBedPack.particleAlpha(props);
    if (h_particle === undefined) return undefined;
    const radiationSkippedReason = props.liquid
      ? undefined
      : VdiM5GasFluidizedNusselt.radiationSkippedReason(props);
    const finePowderWarning = props.d_p_m < VDI_M5_FLUIDIZED.finePowderDiameter_m
      ? 'Particle diameter is below 40 µm; M5 says the fine-powder trend is not decided by the data.'
      : undefined;
    return {
      U_mf_m_s: props.U_mf_m_s,
      U_t_m_s: props.U_t_m_s,
      U_mf_supplied: props.U_mf_supplied,
      voidage: props.voidage,
      h_wall_W_m2K,
      h_particle_W_m2K: h_particle,
      regime: FluidizedBedRegime.Fluidized,
      ...(radiationSkippedReason ? { radiationSkippedReason } : {}),
      ...(finePowderWarning ? { finePowderWarning } : {}),
    };
  }

  private static particleAlpha(props: FluidizedBedProps): number | undefined {
    const Ar = VdiM5Fluidization.archimedes(
      props.d_p_m, props.rho_g, props.rho_p, props.mu_g, props.g_m_s2,
    );
    const Re_t = VdiM5Fluidization.reynoldsT(Ar);
    const Pr = (props.mu_g * props.Cp_g) / props.lambda_g;
    if (Re_t === undefined) return undefined;
    const Nu = VdiM5ParticleNusselt.nusselt(Re_t, Pr);
    if (Nu === undefined) return undefined;
    return VdiM5ParticleNusselt.alpha(Nu, props.lambda_g, props.d_p_m);
  }
}
