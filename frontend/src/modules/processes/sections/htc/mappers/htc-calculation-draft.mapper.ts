import type { HtcDraft } from '../types/htc-draft.type';
import { defaultHtcGeometryDims } from './htc-geometry-dims.mapper';
import { htcCalculationGeometryKey } from './htc-calculation-geometry-key.mapper';

/** Draft dims filled for the calculation geometry when the object shape is kept. */
export function htcCalculationDraft(draft: HtcDraft): HtcDraft {
  const key = htcCalculationGeometryKey(draft);
  if (key === draft.geometry) return draft;
  return { ...draft, dims: defaultHtcGeometryDims(key, draft.dims) };
}
