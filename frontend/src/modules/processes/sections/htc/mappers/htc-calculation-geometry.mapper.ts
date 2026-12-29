import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import type { HtcDraft } from '../types/htc-draft.type';
import { htcCalculationGeometryKey } from './htc-calculation-geometry-key.mapper';

/** Geometry record used for the dimensionless request. */
export function htcCalculationGeometry(
  draft: HtcDraft,
  objectGeometry: FlowGeometryInfo,
  geometries: FlowGeometryInfo[],
): FlowGeometryInfo {
  const key = htcCalculationGeometryKey(draft);
  if (key === objectGeometry.key) return objectGeometry;
  return geometries.find((item) => item.key === key) ?? objectGeometry;
}
