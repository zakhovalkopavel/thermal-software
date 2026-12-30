import type { HtcUnits } from '../types/htc-units.type';
import { kelvinToHtcTemperature } from './kelvin-to-htc-temperature.mapper';
import { paToHtcPressure } from './pa-to-htc-pressure.mapper';

/** Convert one stored SI field into the units shown on the HTC form. */
export function htcSiToDisplay(key: string, value: number | null, units: HtcUnits): number | null {
  if (value === null) return null;
  if (key.endsWith('_K')) return kelvinToHtcTemperature(value, units.temperature);
  if (key.endsWith('_Pa')) return paToHtcPressure(value, units.pressure);
  return value;
}
