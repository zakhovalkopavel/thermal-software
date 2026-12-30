import type { HtcUnits } from '../types/htc-units.type';
import { htcSiToDisplay } from './htc-si-to-display.mapper';

/** Convert a record of stored SI values into the units shown on the HTC form. */
export function htcDisplayValues<K extends string>(
  values: Record<K, number | null>,
  units: HtcUnits,
): Record<K, number | null> {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, htcSiToDisplay(key, value as number | null, units)]),
  ) as Record<K, number | null>;
}
