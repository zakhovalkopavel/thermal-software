import { celsiusToKelvin } from '@/shared/utils/celsius-to-kelvin';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import { roundHtcTemperature } from './round-htc-temperature.mapper';

/** Convert a form temperature into kelvin for the API. */
export function htcTemperatureToKelvin(value: number, unit: HtcTemperatureUnit): number {
  return roundHtcTemperature(unit === 'K' ? value : celsiusToKelvin(value));
}
