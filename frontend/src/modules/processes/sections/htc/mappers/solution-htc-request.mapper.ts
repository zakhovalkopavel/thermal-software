import { withoutNulls } from '@/shared/utils/without-nulls';
import { GEOMETRY_DIMENSIONS } from '../constants/geometry-dimensions.constants';
import { GEOMETRY_FORM_DIMENSIONS } from '../constants/geometry-form-dimensions.constants';
import { HTC_UI } from '../constants/htc-ui.constants';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import type { HtcDraft } from '../types/htc-draft.type';
import type { SolutionHtcRequest } from '../types/solution-htc-request.type';

export function toSolutionHtcRequest(draft: HtcDraft, geometry: FlowGeometryInfo): SolutionHtcRequest {
  if (!draft.solutionSolute) throw new Error('Select a salt.');
  if (draft.solutionMassPercent === null) throw new Error('Enter the salt mass percent.');
  if (draft.values.T_fluid_K === null) throw new Error('Enter the bath temperature.');
  if (draft.values.T_surface_K === null) throw new Error('Enter the surface temperature.');
  const missing = geometry.requiredDims.find((key) => draft.dims[key] === null || draft.dims[key] === undefined);
  if (missing) {
    throw new Error(
      `Enter dimension ${GEOMETRY_FORM_DIMENSIONS[geometry.key]?.[missing]?.label ?? GEOMETRY_DIMENSIONS[missing]?.label ?? missing}.`,
    );
  }
  const dimensionKeys = [...geometry.requiredDims, ...(geometry.optionalDims ?? [])];
  const dimensions = withoutNulls(
    Object.fromEntries(dimensionKeys.map((key) => [key, draft.dims[key] ?? null])),
  ) as Record<string, number>;
  const comparison = draft.comparisonEnabled
    ? {
        solute: draft.comparisonSolute,
        massFraction: (draft.comparisonMassPercent ?? draft.solutionMassPercent) / HTC_UI.massPercentPerFraction,
        temperatureK: draft.comparisonTemperature_K ?? draft.values.T_fluid_K,
      }
    : undefined;
  return {
    solute: draft.solutionSolute,
    massFraction: draft.solutionMassPercent / HTC_UI.massPercentPerFraction,
    temperatureK: draft.values.T_fluid_K,
    pressurePa: draft.values.P_Pa ?? HTC_UI.defaultPressurePa,
    T_surface_K: draft.values.T_surface_K,
    geometry: geometry.key,
    dimensions,
    ...(draft.surfaceMaterial && draft.surfaceMaterialKind
      ? { surface: { surfaceMaterial: draft.surfaceMaterial, surfaceMaterialKind: draft.surfaceMaterialKind } }
      : {}),
    ...(draft.T_initial_K !== null ? { T_initial_K: draft.T_initial_K } : {}),
    ...(draft.partRadius_m !== null ? { partRadius_m: draft.partRadius_m } : {}),
    ...(draft.values.g_m_s2 !== null ? { g_m_s2: draft.values.g_m_s2 } : {}),
    ...(comparison ? { comparison } : {}),
    ...(draft.regime === 'convection' || draft.regime === 'nucleate' ? { regime: draft.regime } : {}),
    ...(draft.preferredCorrelation ? { preferredCorrelation: draft.preferredCorrelation } : {}),
    ...(draft.compareAll ? { compareAll: true } : {}),
    ...(draft.compareKeys.length > 0 && !draft.compareAll ? { compareKeys: draft.compareKeys } : {}),
  };
}
