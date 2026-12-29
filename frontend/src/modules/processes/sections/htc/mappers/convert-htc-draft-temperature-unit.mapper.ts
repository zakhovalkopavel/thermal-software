import type { HtcDraft } from '../types/htc-draft.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import { snapHtcKelvinToUnit } from './snap-htc-kelvin-to-unit.mapper';

/** Snap stored kelvin temperatures to integers in the unit selected on the HTC form. */
export function convertHtcDraftTemperatureUnit(draft: HtcDraft, unit: HtcTemperatureUnit): HtcDraft {
  return {
    ...draft,
    comparisonTemperature_K: snapHtcKelvinToUnit(draft.comparisonTemperature_K, unit),
    T_initial_K: snapHtcKelvinToUnit(draft.T_initial_K, unit),
    values: snapHtcKelvinRecord(draft.values, unit),
    condensation: snapHtcKelvinRecord(draft.condensation, unit),
    poolBoiling: snapHtcKelvinRecord(draft.poolBoiling, unit),
    filmBoiling: snapHtcKelvinRecord(draft.filmBoiling, unit),
  };
}

function snapHtcKelvinRecord<K extends string>(
  values: Record<K, number | null>,
  unit: HtcTemperatureUnit,
): Record<K, number | null> {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      key.endsWith('_K') ? snapHtcKelvinToUnit(value as number | null, unit) : value,
    ]),
  ) as Record<K, number | null>;
}
