import { celsiusToKelvin } from '@/shared/utils/celsius-to-kelvin';
import { kelvinToCelsius } from '@/shared/utils/kelvin-to-celsius';
import type { HtcDraft } from '../types/htc-draft.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';

/** Snap stored kelvin temperatures to integers in the unit selected on the HTC form. */
export function convertHtcDraftTemperatureUnit(draft: HtcDraft, unit: HtcTemperatureUnit): HtcDraft {
  return {
    ...draft,
    comparisonTemperature_K: snapHtcKelvin(draft.comparisonTemperature_K, unit),
    values: snapHtcKelvinRecord(draft.values, unit),
    condensation: snapHtcKelvinRecord(draft.condensation, unit),
    poolBoiling: snapHtcKelvinRecord(draft.poolBoiling, unit),
    filmBoiling: snapHtcKelvinRecord(draft.filmBoiling, unit),
  };
}

function snapHtcKelvin(value: number | null, unit: HtcTemperatureUnit): number | null {
  if (value === null) return null;
  if (unit === 'C') return celsiusToKelvin(Math.round(kelvinToCelsius(value)));
  return Math.round(value);
}

function snapHtcKelvinRecord<K extends string>(
  values: Record<K, number | null>,
  unit: HtcTemperatureUnit,
): Record<K, number | null> {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      key.endsWith('_K') ? snapHtcKelvin(value as number | null, unit) : value,
    ]),
  ) as Record<K, number | null>;
}
