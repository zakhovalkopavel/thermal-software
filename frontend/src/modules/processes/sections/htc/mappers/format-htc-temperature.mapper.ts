import { formatValue } from '@/shared/ui/calc';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import { htcResultTemperature } from './htc-result-temperature.mapper';
import { htcTemperatureUnitLabel } from './htc-temperature-unit-label.mapper';

/** Format a stored kelvin temperature in the selected HTC unit. */
export function formatHtcTemperature(kelvin: number, unit: HtcTemperatureUnit): string {
  return `${formatValue(htcResultTemperature(kelvin, unit))} ${htcTemperatureUnitLabel(unit)}`;
}
