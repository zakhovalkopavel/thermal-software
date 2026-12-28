import { HTC_UI } from '../constants/htc-ui.constants';
import type { FluidMode } from '../types/fluid-mode.type';
import type { HtcDraft } from '../types/htc-draft.type';
import { applyHtcRegime } from './htc-regime-draft.mapper';

/** Switch HTC medium mode. A gas or mixture entering liquid drops the gas T until a liquid is chosen. */
export function switchHtcFluidMode(draft: HtcDraft, mode: FluidMode): HtcDraft {
  if (mode === draft.fluidMode) return draft;
  if (mode === 'solution') return toSolution(draft);
  const next = mode === 'liquid' && isGas(draft.fluidMode) ? toLiquidPending(draft) : { ...draft, fluidMode: mode };
  if (isPhaseChange(draft.regime)) {
    if (mode === 'liquid') return applyHtcRegime(next, draft.regime);
    return { ...applyHtcRegime(next, 'convection'), fluidMode: mode };
  }
  return next;
}

function toSolution(draft: HtcDraft): HtcDraft {
  return applyHtcRegime(
    {
      ...draft,
      fluidMode: 'solution',
      transferSide: 'external',
      geometry: 'vertical_plate',
      dims: { ...draft.dims, b: draft.dims.b ?? HTC_UI.solutionPlateHeight_m },
      values: {
        ...draft.values,
        T_fluid_K: HTC_UI.solutionBath_K,
        T_surface_K: HTC_UI.solutionSurface_K,
        w_m_s: 0,
      },
    },
    draft.regime === 'nucleate' ? 'nucleate' : 'convection',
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
