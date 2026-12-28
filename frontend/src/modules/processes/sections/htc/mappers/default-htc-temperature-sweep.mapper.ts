import { HTC_UI } from '../constants/htc-ui.constants';
import type { HtcLiquidWindow } from '../types/htc-liquid-window.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import type { TemperatureSweepDraft } from '../types/temperature-sweep-draft.type';
import { snapHtcAutoselectKelvin } from './snap-htc-autoselect-kelvin.mapper';

/** Default bath-temperature sweep around the current medium T, clamped to the liquid window. */
export function defaultHtcTemperatureSweep(
  temperatureK: number | undefined,
  window: HtcLiquidWindow | null,
  unit: HtcTemperatureUnit = HTC_UI.defaultTemperatureUnit,
): TemperatureSweepDraft {
  const T = temperatureK ?? HTC_UI.solutionBath_K;
  const delta = HTC_UI.temperatureSweepDeltaT_K;
  let from_K = T - delta;
  let to_K = T + delta;
  if (window?.Tmin_K != null) from_K = Math.max(from_K, window.Tmin_K);
  if (window?.Tmax_K != null) to_K = Math.min(to_K, window.Tmax_K);
  if (to_K <= from_K && window?.Tmin_K != null && window.Tmax_K != null) {
    from_K = window.Tmin_K;
    to_K = window.Tmax_K;
  }
  return {
    from_K: snapHtcAutoselectKelvin(from_K, unit, window),
    to_K: snapHtcAutoselectKelvin(to_K, unit, window),
    points: HTC_UI.solutionSweepPoints,
  };
}
