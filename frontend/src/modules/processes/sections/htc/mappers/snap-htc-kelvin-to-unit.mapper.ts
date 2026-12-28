import { celsiusToKelvin } from '@/shared/utils/celsius-to-kelvin';
import { kelvinToCelsius } from '@/shared/utils/kelvin-to-celsius';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';

/** Snap a stored kelvin temperature to an integer in the selected HTC unit. */
export function snapHtcKelvinToUnit(
  value: number | null,
  unit: HtcTemperatureUnit,
): number | null {
  if (value === null) return null;
  if (unit === 'C') return celsiusToKelvin(Math.round(kelvinToCelsius(value)));
  return Math.round(value);
}
