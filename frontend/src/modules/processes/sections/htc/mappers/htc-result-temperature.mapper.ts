import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import { kelvinToHtcTemperature } from './kelvin-to-htc-temperature.mapper';

/** Convert a stored kelvin result or plot temperature; °C values round to an integer. */
export function htcResultTemperature(kelvin: number, unit: HtcTemperatureUnit): number {
  const converted = kelvinToHtcTemperature(kelvin, unit);
  return unit === 'C' ? Math.round(converted) : converted;
}
