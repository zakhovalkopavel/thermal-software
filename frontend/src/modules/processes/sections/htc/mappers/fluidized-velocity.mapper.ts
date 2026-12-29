import { HTC_UI } from '../constants/htc-ui.constants';
import type { FluidizedBedLimits } from '../types/fluidized-bed-limits.type';
import { fluidizedVelocitySweep } from './fluidized-velocity-sweep.mapper';

/**
 * Flow velocity of a bed: the chosen one while it fluidizes the bed, otherwise the
 * velocity of the highest h. Unchanged until the limits are known.
 */
export function fluidizedVelocity(chosen_m_s: number | null, limits: FluidizedBedLimits | undefined): number | null {
  if (!limits) return chosen_m_s;
  const { from_m_s, to_m_s } = fluidizedVelocitySweep(limits);
  if (chosen_m_s !== null && chosen_m_s >= from_m_s && chosen_m_s <= to_m_s) return chosen_m_s;
  const best = limits.U_hmax_m_s ?? Math.sqrt(from_m_s * to_m_s);
  return Math.min(Math.max(Number(best.toPrecision(HTC_UI.velocitySliderDigits)), from_m_s), to_m_s);
}
