import { KALININ_PEAK_FLUX } from '../constants/kalinin-peak-flux.constants';
import { ChfProps } from '../types/chf-props.type';

/** Peak heat flux of a wall inclined to the horizon, `KalininBerlinKostiouk1987` (60). */
export class KalininPeakFlux {
  /** Flux with the Kutateladze subcooling factor of eq. (60). `inclination_deg` is 0 on a face-up plate. */
  static flux(props: ChfProps, deltaT_sub_K: number, inclination_deg: number): number | undefined {
    const saturated = KalininPeakFlux.saturated(props, inclination_deg);
    if (saturated === undefined) return undefined;
    if (!(deltaT_sub_K > 0) || !(props.h_fg > 0) || !(props.rho_v > 0)) return saturated;
    const factor = 1 + KALININ_PEAK_FLUX.subcoolCoefficient
      * (props.rho_l / props.rho_v) ** KALININ_PEAK_FLUX.densityExponent
      * props.Cp_l * deltaT_sub_K / props.h_fg;
    return saturated * factor;
  }

  private static saturated(props: ChfProps, inclination_deg: number): number | undefined {
    const { rho_l, rho_v, sigma, h_fg, g_m_s2 } = props;
    if (!(rho_l > rho_v) || !(rho_v > 0) || !(sigma > 0) || !(h_fg > 0) || !(g_m_s2 > 0)) {
      return undefined;
    }
    if (!(inclination_deg >= 0) || !(inclination_deg < KALININ_PEAK_FLUX.orientationLimit_deg)) {
      return undefined;
    }
    const orientation = Math.sqrt(1 - inclination_deg / KALININ_PEAK_FLUX.orientationLimit_deg);
    return KALININ_PEAK_FLUX.coefficient * orientation * h_fg * Math.sqrt(rho_v)
      * ((rho_l - rho_v) * g_m_s2 * sigma) ** 0.25;
  }
}
