import { celsiusToKelvin } from '@/shared/utils/celsius-to-kelvin';
import { kelvinToCelsius } from '@/shared/utils/kelvin-to-celsius';
import type { TemperatureSweep } from '../types/temperature-sweep.type';

/** Convert an absolute temperature on unit toggle; rounds to integer. Manual float entry is unchanged. */
export function convertTemperatureSweepBoundary(
  value: number | null,
  from: TemperatureSweep['unit'],
  to: TemperatureSweep['unit'],
): number | null {
  if (value === null || from === to) return value;
  const shifted = to === 'K' ? celsiusToKelvin(value) : kelvinToCelsius(value);
  return Math.round(shifted);
}
