import { HTC_UI } from '../constants/htc-ui.constants';
import type { HtcDraft } from '../types/htc-draft.type';
import type { HtcLiquidWindow } from '../types/htc-liquid-window.type';
import { htcLiquidWindowTemperature } from './htc-liquid-window-temperature.mapper';
import { htcTemperatureInsideWindow } from './htc-temperature-inside-window.mapper';

/** Keep a solution bath temperature that is already inside the window; otherwise preset it. */
export function applyHtcSolutionSpan(draft: HtcDraft, window: HtcLiquidWindow): HtcDraft {
  if (draft.fluidMode !== 'solution') return draft;
  if (!window.capable) return draft;
  if (htcTemperatureInsideWindow(draft.values.T_fluid_K, window)) return draft;
  const temps = htcLiquidWindowTemperature(window);
  if (!temps) return draft;
  const T_surface_K =
    draft.regime === 'nucleate'
      ? (draft.values.T_surface_K ?? temps.T_surface_K)
      : temps.T_surface_K;
  if (
    draft.values.T_fluid_K === temps.T_fluid_K
    && draft.values.T_surface_K === T_surface_K
  ) {
    return draft;
  }
  return {
    ...draft,
    values: {
      ...draft.values,
      T_fluid_K: temps.T_fluid_K,
      T_surface_K: T_surface_K ?? HTC_UI.solutionSurface_K,
    },
  };
}
