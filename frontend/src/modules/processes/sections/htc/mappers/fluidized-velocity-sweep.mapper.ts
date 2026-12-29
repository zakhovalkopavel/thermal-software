import { HTC_UI } from '../constants/htc-ui.constants';
import type { FluidizedBedLimits } from '../types/fluidized-bed-limits.type';
import type { VelocityRange } from '../types/velocity-range.type';

const DIGITS = HTC_UI.velocitySliderDigits;

/** Chart range strictly inside the fluidized range, with ends rounded inward to three digits. */
export function fluidizedVelocitySweep(limits: FluidizedBedLimits): VelocityRange & { points: number } {
  const step = (value: number) => 10 ** (Math.floor(Math.log10(value)) - DIGITS + 1);
  const from = (Math.floor(limits.U_mf_m_s / step(limits.U_mf_m_s)) + 1) * step(limits.U_mf_m_s);
  const to = (Math.ceil(limits.U_t_m_s / step(limits.U_t_m_s)) - 1) * step(limits.U_t_m_s);
  return {
    from_m_s: Number(from.toPrecision(DIGITS)),
    to_m_s: Number(to.toPrecision(DIGITS)),
    points: HTC_UI.sweep.defaultPoints,
  };
}
