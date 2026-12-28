import { HTC_REGIME } from '../constants/htc-regime.constants';
import { HTC_UI } from '../constants/htc-ui.constants';
import type { HtcDraft } from '../types/htc-draft.type';
import type { HtcRegime } from '../types/htc-regime.type';
import { defaultHtcGeometryDims } from './htc-geometry-dims.mapper';
import { geometryTransferSide } from './geometry-transfer-side.mapper';

const CONVECTION_FALLBACK = { geometry: 'pipe_circular', dims: { a: 0.05 } };

/** Select the predicted regime and matching geometry without resetting temperatures. */
export function preselectHtcRegime(draft: HtcDraft, regime: HtcRegime): HtcDraft {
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
  if (regime === 'nucleate') {
    return withGeometry(draft, 'nucleate', HTC_REGIME.nucleateGeometry, draft.dims);
  }
  if (regime === 'film') {
    const geometry = isFilm(draft.geometry) ? draft.geometry : HTC_REGIME.defaults.film.geometry;
    return withGeometry(draft, 'film', geometry, defaultHtcGeometryDims(geometry, draft.dims));
  }
  if (regime === 'condensation') {
    const geometry = isCondensation(draft.geometry)
      ? draft.geometry
      : HTC_REGIME.defaults.condensation.geometry;
    return withGeometry(draft, 'condensation', geometry, defaultHtcGeometryDims(geometry, draft.dims));
  }
  if (isPhaseChange(draft.geometry)) {
    return withGeometry(draft, 'convection', CONVECTION_FALLBACK.geometry, CONVECTION_FALLBACK.dims);
  }
  return { ...draft, regime: 'convection' };
}

function withGeometry(
  draft: HtcDraft,
  regime: HtcRegime,
  geometry: string,
  dims: Record<string, number | null>,
): HtcDraft {
  return {
    ...draft,
    regime,
    geometry,
    dims,
    transferSide: geometryTransferSide(geometry),
  };
}

function isFilm(geometry: string): boolean {
  return (HTC_REGIME.filmGeometries as readonly string[]).includes(geometry);
}

function isCondensation(geometry: string): boolean {
  return (HTC_REGIME.condensationGeometries as readonly string[]).includes(geometry);
}

function isPhaseChange(geometry: string): boolean {
  return geometry === HTC_REGIME.nucleateGeometry || isFilm(geometry) || isCondensation(geometry);
}
