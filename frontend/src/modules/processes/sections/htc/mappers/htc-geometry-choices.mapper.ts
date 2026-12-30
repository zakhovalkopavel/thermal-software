import { HTC_GEOMETRY_FORMS } from '../constants/htc-geometry-forms.constants';
import { HTC_PHASE_CHANGE_GEOMETRY } from '../constants/htc-phase-change-geometry.constants';
import { HTC_REGIME } from '../constants/htc-regime.constants';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import type { HtcDraft } from '../types/htc-draft.type';
import { geometryTransferSide } from './geometry-transfer-side.mapper';

/** Object shapes for the selected transfer side. Phase-change keys stay off the form list. */
export function htcGeometryChoices(
  geometries: FlowGeometryInfo[],
  draft: HtcDraft,
): FlowGeometryInfo[] {
  const side = geometries.filter((item) => geometryTransferSide(item) === draft.transferSide);
  if (draft.fluidMode === 'fluidized') {
    return side.filter((item) => item.key === HTC_REGIME.fluidizedGeometry);
  }
  return side.filter(
    (item) =>
      !(HTC_PHASE_CHANGE_GEOMETRY.hiddenObjectKeys as readonly string[]).includes(item.key)
      && !(HTC_GEOMETRY_FORMS.hiddenAliasKeys as readonly string[]).includes(item.key)
      && !(HTC_GEOMETRY_FORMS.hiddenForRevision as readonly string[]).includes(item.key),
  );
}
