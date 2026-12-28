import { CONDENSATION_GEOMETRIES } from '../constants/condensation-geometries.constants';
import type { HtcDraft } from '../types/htc-draft.type';
import type { HtcLiquidWindow } from '../types/htc-liquid-window.type';
import { htcTemperatureInsideWindow } from './htc-temperature-inside-window.mapper';

/** User-facing error when a liquid or solution (T, P) is outside the liquid state. */
export function htcLiquidStateError(draft: HtcDraft, window: HtcLiquidWindow | null): string | null {
  if (draft.fluidMode !== 'liquid' && draft.fluidMode !== 'solution') return null;
  if ((CONDENSATION_GEOMETRIES as readonly string[]).includes(draft.geometry)) return null;
  if (!window) return null;
  if (!window.capable) {
    return window.message ?? 'This medium has no liquid state at the stated pressure.';
  }
  const T = draft.values.T_fluid_K;
  if (T == null) return null;
  if (htcTemperatureInsideWindow(T, window)) return null;
  const label = draft.fluidMode === 'solution' ? draft.solutionSolute : (draft.liquidCompound?.id ?? 'liquid');
  return (
    `${label} is not liquid at T=${T} K`
    + ` (liquid window ${window.Tmin_K ?? '—'}–${window.Tmax_K ?? '—'} K).`
  );
}
