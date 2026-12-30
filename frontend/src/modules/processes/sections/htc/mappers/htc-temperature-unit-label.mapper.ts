import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';

export function htcTemperatureUnitLabel(unit: HtcTemperatureUnit): string {
  return unit === 'C' ? '°C' : 'K';
}
