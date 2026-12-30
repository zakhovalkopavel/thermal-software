import { HTC_UI } from '../constants/htc-ui.constants';
import type { HtcDraft } from '../types/htc-draft.type';
import type { HtcRegime } from '../types/htc-regime.type';
import type { RegimeHint } from '../types/regime-hint.type';
import { htcObjectGeometry } from './htc-object-geometry.mapper';

/**
 * Select the predicted regime and keep the object geometry.
 * Transition boiling has no form of its own; it uses the pool-boiling form, and the hint gives its HTC.
 */
export function preselectHtcRegime(
  draft: HtcDraft,
  predicted: HtcRegime | NonNullable<RegimeHint['regime']>,
): HtcDraft {
  const regime: HtcRegime = predicted === 'transition' ? 'nucleate' : predicted;
  if (draft.fluidMode === 'solution') {
    const solutionRegime = regime === 'nucleate' ? 'nucleate' : 'convection';
    return {
      ...draft,
      regime: solutionRegime,
      geometry: 'vertical_plate',
      transferSide: 'external',
      dims: { ...draft.dims, b: draft.dims.b ?? HTC_UI.solutionPlateHeight_m },
    };
  }
  const object = htcObjectGeometry(draft);
  if (regime === 'nucleate' || regime === 'film' || regime === 'condensation') {
    return { ...draft, ...object, regime };
  }
  return { ...draft, ...object, regime: 'convection' };
}
