import { assertRequiredNumbers } from '../../../mappers/required-numbers.mapper';
import { withoutNulls } from '@/shared/utils/without-nulls';
import { CONDENSATION_GEOMETRIES } from '../constants/condensation-geometries.constants';
import { GEOMETRY_DIMENSIONS } from '../constants/geometry-dimensions.constants';
import { HTC_FIELDS } from '../constants/htc-fields.constants';
import { HTC_REGIME } from '../constants/htc-regime.constants';
import { HTC_UI } from '../constants/htc-ui.constants';
import type { CondensationFilmInput } from '../types/condensation-film-input.type';
import type { DimensionlessInput } from '../types/dimensionless-input.type';
import type { FilmBoilingInput } from '../types/film-boiling-input.type';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import type { HtcDraft } from '../types/htc-draft.type';
import type { PoolBoilingInput } from '../types/pool-boiling-input.type';

const isCondensation = (key: string) =>
  (CONDENSATION_GEOMETRIES as readonly string[]).includes(key);
const isFilmBoiling = (key: string) =>
  (HTC_REGIME.filmGeometries as readonly string[]).includes(key);
const isPoolBoiling = (key: string) => key === HTC_REGIME.nucleateGeometry;

/** Throws a user-facing message when a required field is missing. */
export function toDimensionlessInput(draft: HtcDraft, geometry: FlowGeometryInfo): DimensionlessInput {
  const condensationGeometry = isCondensation(geometry.key);
  const poolGeometry = isPoolBoiling(geometry.key);
  const filmGeometry = isFilmBoiling(geometry.key);
  const boilingGeometry = poolGeometry || filmGeometry;
  assertRequiredNumbers(
    condensationGeometry ? HTC_FIELDS.condensationMain : boilingGeometry ? HTC_FIELDS.boilingMain : HTC_FIELDS.main,
    draft.values,
  );
  const missing = geometry.requiredDims.find((key) => draft.dims[key] === null || draft.dims[key] === undefined);
  if (missing) throw new Error(`Enter dimension ${GEOMETRY_DIMENSIONS[missing]?.label ?? missing}.`);
  if (draft.fluidMode === 'named' && !draft.fluid) throw new Error('Select a fluid.');
  if (draft.fluidMode === 'liquid' && !draft.liquidCompound) throw new Error('Select a liquid.');

  const dimensionKeys = [...geometry.requiredDims, ...(geometry.optionalDims ?? [])];
  const dimensions = withoutNulls(Object.fromEntries(dimensionKeys.map((key) => [key, draft.dims[key] ?? null]))) as Record<string, number>;
  const fluid =
    draft.fluidMode === 'mixture'
      ? { fluid: HTC_UI.gasMixFluid, composition: draft.composition }
      : draft.fluidMode === 'liquid'
        ? { compoundId: draft.liquidCompound!.id, phase: 'liquid' as const }
        : { fluid: draft.fluid };

  const condensation = condensationGeometry
    ? (withoutNulls(draft.condensation) as CondensationFilmInput)
    : undefined;
  const poolBoiling = poolGeometry
    ? ({
        ...(withoutNulls(draft.poolBoiling) as PoolBoilingInput),
        ...(draft.copperCylinder ? { copperCylinder: true } : {}),
      } as PoolBoilingInput)
    : undefined;
  const filmBoiling = filmGeometry
    ? (withoutNulls(draft.filmBoiling) as FilmBoilingInput)
    : undefined;

  return {
    geometry: geometry.key,
    ...fluid,
    ...withoutNulls(draft.values),
    ...(Object.keys(dimensions).length > 0 ? { dimensions } : {}),
    ...(condensation && Object.keys(condensation).length > 0 ? { condensation } : {}),
    ...(poolBoiling && Object.keys(poolBoiling).length > 0 ? { poolBoiling } : {}),
    ...(filmBoiling && Object.keys(filmBoiling).length > 0 ? { filmBoiling } : {}),
    ...(draft.forceRegime ? { forceRegime: draft.forceRegime } : {}),
    ...(draft.preferredCorrelation ? { preferredCorrelation: draft.preferredCorrelation } : {}),
    isHeating: draft.isHeating,
    compareAll: draft.compareAll,
  };
}
