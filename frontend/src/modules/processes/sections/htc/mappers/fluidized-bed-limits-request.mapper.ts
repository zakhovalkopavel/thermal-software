import { HTC_REGIME } from '../constants/htc-regime.constants';
import type { DimensionlessInput } from '../types/dimensionless-input.type';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import type { HtcDraft } from '../types/htc-draft.type';
import { toDimensionlessInput } from './dimensionless-request.mapper';

/** Request for U_mf, U_t and the velocity of the highest h. Null while the form lacks an input that sets them. */
export function fluidizedBedLimitsRequest(
  draft: HtcDraft,
  geometry: FlowGeometryInfo | undefined,
): DimensionlessInput | null {
  if (draft.fluidMode !== 'fluidized' || geometry?.key !== HTC_REGIME.fluidizedGeometry) return null;
  try {
    const { fluid, compoundId, phase, T_fluid_K, P_Pa, g_m_s2, dimensions, fluidizedBed, preferredCorrelation } =
      toDimensionlessInput(draft, geometry);
    return { geometry: geometry.key, fluid, compoundId, phase, T_fluid_K, P_Pa, g_m_s2, dimensions, fluidizedBed, preferredCorrelation };
  } catch {
    return null;
  }
}
