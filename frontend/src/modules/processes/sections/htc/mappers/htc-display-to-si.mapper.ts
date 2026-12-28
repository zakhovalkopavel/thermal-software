import type { HtcUnits } from '../types/htc-units.type';
import { htcPressureToPa } from './htc-pressure-to-pa.mapper';
import { htcTemperatureToKelvin } from './htc-temperature-to-kelvin.mapper';

/** Convert one displayed HTC field back into stored SI. */
export function htcDisplayToSi(key: string, value: number | null, units: HtcUnits): number | null {
  if (value === null) return null;
  if (key.endsWith('_K')) return htcTemperatureToKelvin(value, units.temperature);
  if (key.endsWith('_Pa')) return htcPressureToPa(value, units.pressure);
  return value;
}
