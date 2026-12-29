import { HTC_UI } from '../constants/htc-ui.constants';
import type { HtcLiquidWindow } from '../types/htc-liquid-window.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import type { TemperatureSweepDraft } from '../types/temperature-sweep-draft.type';
import { snapHtcAutoselectKelvin } from './snap-htc-autoselect-kelvin.mapper';

type Window = Pick<HtcLiquidWindow, 'Tmin_K' | 'Tmax_K'> | null | undefined;

/** Default bath-temperature range of a fluidized bed, kept where the particle is solid and a liquid stays liquid. */
export function fluidizedTemperatureSweep(
  temperatureK: number,
  windows: Window[],
  unit: HtcTemperatureUnit = HTC_UI.defaultTemperatureUnit,
): TemperatureSweepDraft {
  const lows = windows.flatMap((window) => (window?.Tmin_K == null ? [] : [window.Tmin_K]));
  const highs = windows.flatMap((window) => (window?.Tmax_K == null ? [] : [window.Tmax_K]));
  const floor = Math.min(temperatureK, HTC_UI.fluidizedSweepMinT_K);
  const from_K = Math.max(temperatureK - HTC_UI.fluidizedSweepDeltaT_K, floor, ...lows);
  const to_K = Math.min(temperatureK + HTC_UI.fluidizedSweepDeltaT_K, ...highs);
  const window = {
    Tmin_K: lows.length > 0 ? Math.max(...lows) : null,
    Tmax_K: highs.length > 0 ? Math.min(...highs) : null,
  };
  return {
    from_K: snapHtcAutoselectKelvin(from_K, unit, window),
    to_K: snapHtcAutoselectKelvin(to_K, unit, window),
    points: HTC_UI.fluidizedTemperatureChartPoints,
  };
}
