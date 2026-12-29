import { formatValue } from '@/shared/ui/calc';
import type { FluidizedBedLimits } from '../types/fluidized-bed-limits.type';

/** Form warning when the flow velocity does not fluidize the bed. */
export function fluidizedVelocityWarning(
  velocity_m_s: number | null,
  limits: FluidizedBedLimits | undefined,
): string | null {
  if (velocity_m_s === null || !limits) return null;
  if (velocity_m_s <= limits.U_mf_m_s) {
    return `The bed stays fixed at this velocity. Enter more than ${formatValue(limits.U_mf_m_s)} m/s.`;
  }
  if (velocity_m_s >= limits.U_t_m_s) {
    return `The flow carries particles out of the bed at this velocity. Enter less than ${formatValue(limits.U_t_m_s)} m/s.`;
  }
  return null;
}
