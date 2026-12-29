import type { CompoundSolidBounds } from '../../../../materials/types/compound-solid-bounds.type';

/** True when the solid window is missing, T is unset, or T sits inside [Tmin, Tmax]. */
export function htcSolidCoversTemperature(
  bounds: CompoundSolidBounds | undefined,
  T_K: number | null,
): boolean {
  if (!bounds) return true;
  if (!bounds.capable) return false;
  if (T_K === null) return true;
  if (bounds.Tmin_K != null && T_K < bounds.Tmin_K) return false;
  if (bounds.Tmax_K != null && T_K > bounds.Tmax_K) return false;
  return true;
}
