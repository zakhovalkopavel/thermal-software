import { HTC_GEOMETRY_FORMS } from '../constants/htc-geometry-forms.constants';
import { HTC_PHASE_CHANGE_GEOMETRY } from '../constants/htc-phase-change-geometry.constants';
import { HTC_REGIME } from '../constants/htc-regime.constants';
import type { HtcDraft } from '../types/htc-draft.type';

/** Restore an object shape when the draft still holds a phase-change or regime-alias key. */
export function htcObjectGeometry(draft: HtcDraft): { geometry: string; dims: Record<string, number | null> } {
  const restored = HTC_GEOMETRY_FORMS.restoreAlias[draft.geometry as keyof typeof HTC_GEOMETRY_FORMS.restoreAlias];
  if (restored) return { geometry: restored, dims: draft.dims };
  const hiddenForRevision = (HTC_GEOMETRY_FORMS.hiddenForRevision as readonly string[])
    .includes(draft.geometry);
  if (
    !hiddenForRevision
    && (
      !(HTC_PHASE_CHANGE_GEOMETRY.hiddenObjectKeys as readonly string[]).includes(draft.geometry)
      || draft.geometry === HTC_REGIME.fluidizedGeometry
    )
  ) {
    return { geometry: draft.geometry, dims: draft.dims };
  }
  if (draft.transferSide === 'external') {
    return { geometry: 'vertical_plate', dims: { ...draft.dims, b: draft.dims.b ?? 0.1 } };
  }
  return { geometry: 'pipe_circular', dims: { a: draft.dims.a ?? 0.05 } };
}
