import { CONDENSATION_GEOMETRIES } from '../constants/condensation-geometries.constants';
import { HTC_UI } from '../constants/htc-ui.constants';
import type { HtcDraft } from '../types/htc-draft.type';
import type { HtcLiquidWindow } from '../types/htc-liquid-window.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import { htcLiquidWindowTemperature } from './htc-liquid-window-temperature.mapper';
import { htcTemperatureInsideWindow } from './htc-temperature-inside-window.mapper';
import { snapHtcAutoselectKelvin } from './snap-htc-autoselect-kelvin.mapper';

/** Keep a liquid temperature that is already adequate; otherwise write a window preset. */
export function applyHtcLiquidBounds(
  draft: HtcDraft,
  bounds: HtcLiquidWindow,
  unit: HtcTemperatureUnit = HTC_UI.defaultTemperatureUnit,
): HtcDraft {
  if (draft.fluidMode !== 'liquid') return draft;
  if ((CONDENSATION_GEOMETRIES as readonly string[]).includes(draft.geometry)) return draft;
  if (bounds.id != null && draft.liquidCompound?.id !== bounds.id) return draft;
  if (!bounds.capable) return draft;
  if (htcTemperatureInsideWindow(draft.values.T_fluid_K, bounds)) return draft;
  const temps = presetLiquidTemperature(draft, bounds, unit);
  if (!temps) return draft;
  if (draft.values.T_fluid_K === temps.T_fluid_K && draft.values.T_surface_K === temps.T_surface_K) {
    return draft;
  }
  return {
    ...draft,
    values: { ...draft.values, T_fluid_K: temps.T_fluid_K, T_surface_K: temps.T_surface_K },
  };
}

function presetLiquidTemperature(
  draft: HtcDraft,
  bounds: HtcLiquidWindow,
  unit: HtcTemperatureUnit,
): { T_fluid_K: number; T_surface_K: number | null } | null {
  if (draft.regime === 'convection') return htcLiquidWindowTemperature(bounds, unit);
  const T = draft.values.T_fluid_K;
  const Tmax = bounds.Tmax_K;
  const Tmin = bounds.Tmin_K;
  let T_fluid_K: number | null = null;
  if (T == null) T_fluid_K = Tmax ?? Tmin;
  else if (Tmax != null && T > Tmax) T_fluid_K = Tmax;
  else if (Tmin != null && T < Tmin) T_fluid_K = Tmin;
  if (T_fluid_K == null) return null;
  return {
    T_fluid_K: snapHtcAutoselectKelvin(T_fluid_K, unit, bounds),
    T_surface_K: draft.values.T_surface_K,
  };
}
