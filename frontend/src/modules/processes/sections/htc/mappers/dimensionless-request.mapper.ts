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
import type { FlowBoilingInput } from '../types/flow-boiling-input.type';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import type { FluidizedBedInput } from '../types/fluidized-bed-input.type';
import type { HtcDraft } from '../types/htc-draft.type';
import type { PoolBoilingInput } from '../types/pool-boiling-input.type';
import { geometryTransferSide } from './geometry-transfer-side.mapper';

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
  const flowBoilingGeometry = geometry.key === HTC_REGIME.flowBoilingGeometry;
  const fluidizedGeometry = geometry.key === HTC_REGIME.fluidizedGeometry;
  const boilingGeometry = poolGeometry || filmGeometry;
  assertRequiredNumbers(
    condensationGeometry
      ? HTC_FIELDS.condensationMain
      : boilingGeometry
        ? HTC_FIELDS.boilingMain
        : flowBoilingGeometry
          ? HTC_FIELDS.flowBoilingMain
          : HTC_FIELDS.main,
    draft.values,
  );
  if (flowBoilingGeometry) assertRequiredNumbers(HTC_FIELDS.flowBoiling, draft.flowBoiling);
  if (fluidizedGeometry) assertRequiredNumbers(HTC_FIELDS.fluidizedBed, draft.fluidizedBed);
  if (geometry.key === 'condensation_in_tube' && (draft.condensation.G_kg_m2s === null || draft.condensation.x === null)) {
    throw new Error('Enter in-tube mass flux G and quality x.');
  }
  if (
    geometry.key === 'condensation_finned_tube'
    && draft.condensation.eta_f === null
    && draft.condensation.lambda_f === null
  ) {
    throw new Error('Enter fin efficiency η_f or fin conductivity λ_f.');
  }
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
  const flowBoiling = flowBoilingGeometry
    ? ({
        ...(withoutNulls(draft.flowBoiling) as FlowBoilingInput),
        horizontal: draft.flowBoilingHorizontal,
      } as FlowBoilingInput)
    : undefined;
  const fluidizedBed = fluidizedGeometry
    ? (withoutNulls(draft.fluidizedBed) as FluidizedBedInput)
    : undefined;

  return {
    geometry: geometry.key,
    ...fluid,
    ...withoutNulls(draft.values),
    ...(Object.keys(dimensions).length > 0 ? { dimensions } : {}),
    ...(condensation && Object.keys(condensation).length > 0 ? { condensation } : {}),
    ...(poolBoiling && Object.keys(poolBoiling).length > 0 ? { poolBoiling } : {}),
    ...(filmBoiling && Object.keys(filmBoiling).length > 0 ? { filmBoiling } : {}),
    ...(flowBoiling ? { flowBoiling } : {}),
    ...(fluidizedBed ? { fluidizedBed } : {}),
    ...(flowBoilingGeometry
      ? { condensation: { T_sat_K: draft.values.T_fluid_K ?? undefined } }
      : {}),
    ...(draft.forceRegime ? { forceRegime: draft.forceRegime } : {}),
    ...(draft.preferredCorrelation ? { preferredCorrelation: draft.preferredCorrelation } : {}),
    isHeating: draft.isHeating,
    compareAll: draft.compareAll,
    ...(draft.compareKeys.length > 0 && !draft.compareAll ? { compareKeys: draft.compareKeys } : {}),
    transferSide: geometryTransferSide(geometry),
    ...surfacePayload(draft, poolGeometry, filmGeometry),
    ...gasRadiationPayload(draft),
    ...(draft.wallCondition ? { wallCondition: draft.wallCondition } : {}),
    ...(draft.heatedWall ? { heatedWall: draft.heatedWall } : {}),
  };
}

function surfacePayload(
  draft: HtcDraft,
  poolGeometry: boolean,
  filmGeometry: boolean,
): Pick<DimensionlessInput, 'surface' | 'poolBoiling' | 'filmBoiling'> | Record<string, never> {
  const gas = draft.fluidMode === 'named' || draft.fluidMode === 'mixture';
  const liquid = draft.fluidMode === 'liquid';
  if (!gas && !liquid && !poolGeometry && !filmGeometry) return {};
  const surface = {
    ...(draft.surfaceMaterial && draft.surfaceMaterialKind
      ? { surfaceMaterial: draft.surfaceMaterial, surfaceMaterialKind: draft.surfaceMaterialKind }
      : {}),
    ...(draft.emissivity !== null ? { emissivity: draft.emissivity } : {}),
  };
  return Object.keys(surface).length > 0 ? { surface } : {};
}

function gasRadiationPayload(draft: HtcDraft): Pick<DimensionlessInput, 'gasRadiation'> | Record<string, never> {
  const gas = draft.fluidMode === 'named' || draft.fluidMode === 'mixture';
  if (!gas || geometryTransferSide(draft.geometry) !== 'external') return {};
  const dimensions = withoutNulls(draft.enclosureDims) as Record<string, number>;
  return {
    gasRadiation: {
      ...(draft.enclosureGeometry ? { bodyGeometry: draft.enclosureGeometry } : {}),
      ...(Object.keys(dimensions).length > 0 ? { dimensions } : {}),
      ...(draft.enclosureVolume_m3 !== null ? { volume_m3: draft.enclosureVolume_m3 } : {}),
      ...(draft.enclosureArea_m2 !== null ? { area_m2: draft.enclosureArea_m2 } : {}),
    },
  };
}
