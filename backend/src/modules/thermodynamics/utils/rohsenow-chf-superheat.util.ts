import { POOL_BOILING_RANGE } from '../constants/pool-boiling-range.constants';

/**
 * Wall superheat at which Auto Rohsenow flux equals CHF.
 * Rohsenow gives \(q \propto \Delta T^{3}\), so
 * \(\Delta T_\mathrm{CHF} = \Delta T\,(q_\mathrm{crit}/q)^{1/3}\).
 */
export function rohsenowChfSuperheat(
  deltaT_K: number,
  q_W_m2: number,
  qCrit_W_m2: number,
): number | undefined {
  if (!(deltaT_K > 0) || !(q_W_m2 > 0) || !(qCrit_W_m2 > 0)) return undefined;
  return deltaT_K * (qCrit_W_m2 / q_W_m2) ** (1 / POOL_BOILING_RANGE.rohsenowFluxExponent);
}
