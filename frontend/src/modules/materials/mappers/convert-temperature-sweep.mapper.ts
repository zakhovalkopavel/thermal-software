import { toQuantityUnits } from '@/shared/units';
import type { TemperatureUnit } from '@/shared/settings';
import type { TemperatureSweep } from '../types/temperature-sweep.type';

const DISPLAY_ONLY_TEMPERATURE = { pressureUnit: 'Pa' } as const;

/** The same sweep in another unit, without rounding. The step is a difference and keeps its value. */
export function convertTemperatureSweep(sweep: TemperatureSweep, unit: TemperatureUnit): TemperatureSweep {
  if (sweep.unit === unit) return sweep;
  const from = toQuantityUnits({ ...DISPLAY_ONLY_TEMPERATURE, temperatureUnit: sweep.unit }).temperature;
  const to = toQuantityUnits({ ...DISPLAY_ONLY_TEMPERATURE, temperatureUnit: unit }).temperature;
  const convert = (value: number | null) => (value === null ? null : to.toDisplay(from.fromInput(value)));
  return {
    ...sweep,
    unit,
    value: convert(sweep.value),
    from: convert(sweep.from),
    to: convert(sweep.to),
  };
}
