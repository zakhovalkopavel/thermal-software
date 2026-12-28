import { kelvinToCelsius } from '@/shared/utils/kelvin-to-celsius';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import { roundHtcTemperature } from './round-htc-temperature.mapper';

/** Convert a stored kelvin temperature into the unit selected on the HTC form. */
export function kelvinToHtcTemperature(kelvin: number, unit: HtcTemperatureUnit): number {
  return roundHtcTemperature(unit === 'K' ? kelvin : kelvinToCelsius(kelvin));
}
