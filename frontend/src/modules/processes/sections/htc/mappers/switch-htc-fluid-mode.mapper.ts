import { HTC_UI } from '../constants/htc-ui.constants';
import type { FluidMode } from '../types/fluid-mode.type';
import type { HtcDraft } from '../types/htc-draft.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import { applyHtcRegime } from './htc-regime-draft.mapper';
import { snapHtcAutoselectKelvin } from './snap-htc-autoselect-kelvin.mapper';

/** Switch HTC medium mode. A gas or mixture entering liquid drops the gas T until a liquid is chosen. */
export function switchHtcFluidMode(
  draft: HtcDraft,
  mode: FluidMode,
  unit: HtcTemperatureUnit = HTC_UI.defaultTemperatureUnit,
): HtcDraft {
  if (mode === draft.fluidMode) return draft;
  if (mode === 'solution') return toSolution(draft, unit);
  const next = mode === 'liquid' && isGas(draft.fluidMode) ? toLiquidPending(draft) : { ...draft, fluidMode: mode };
  if (isPhaseChange(draft.regime)) {
    if (mode === 'liquid') return applyHtcRegime(next, draft.regime, unit);
    return { ...applyHtcRegime(next, 'convection', unit), fluidMode: mode };
  }
  return next;
}

function toSolution(draft: HtcDraft, unit: HtcTemperatureUnit): HtcDraft {
  return applyHtcRegime(
    {
      ...draft,
      fluidMode: 'solution',
      transferSide: 'external',
      geometry: 'vertical_plate',
      dims: { ...draft.dims, b: draft.dims.b ?? HTC_UI.solutionPlateHeight_m },
      values: {
        ...draft.values,
        T_fluid_K: snapHtcAutoselectKelvin(HTC_UI.solutionBath_K, unit),
        T_surface_K: snapHtcAutoselectKelvin(HTC_UI.solutionSurface_K, unit),
        w_m_s: 0,
      },
    },
    draft.regime === 'nucleate' ? 'nucleate' : 'convection',
    unit,
  );
}

function toLiquidPending(draft: HtcDraft): HtcDraft {
  return {
    ...draft,
    fluidMode: 'liquid',
    values: {
      ...draft.values,
      T_fluid_K: null,
      T_surface_K: null,
      P_Pa: null,
    },
  };
}

function isGas(mode: FluidMode): boolean {
  return mode === 'named' || mode === 'mixture';
}

function isPhaseChange(regime: HtcDraft['regime']): boolean {
  return regime === 'nucleate' || regime === 'film' || regime === 'condensation';
}
