import { HTC_REGIME } from '../constants/htc-regime.constants';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import type { HtcDraft } from '../types/htc-draft.type';
import { geometryTransferSide } from './geometry-transfer-side.mapper';

export function htcGeometryChoices(
  geometries: FlowGeometryInfo[],
  draft: HtcDraft,
): FlowGeometryInfo[] {
  const side = geometries.filter((item) => geometryTransferSide(item) === draft.transferSide);
  if (draft.fluidMode === 'solution' || draft.regime === 'convection') {
    return side.filter(
      (item) =>
        item.key !== HTC_REGIME.nucleateGeometry
        && !(HTC_REGIME.filmGeometries as readonly string[]).includes(item.key)
        && !(HTC_REGIME.condensationGeometries as readonly string[]).includes(item.key),
    );
  }
  if (draft.regime === 'film') {
    return side.filter((item) => (HTC_REGIME.filmGeometries as readonly string[]).includes(item.key));
  }
  if (draft.regime === 'condensation') {
    return side.filter((item) => (HTC_REGIME.condensationGeometries as readonly string[]).includes(item.key));
  }
  return side.filter((item) => item.key === HTC_REGIME.nucleateGeometry);
}
