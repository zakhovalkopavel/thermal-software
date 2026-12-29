import { HTC_PHASE_CHANGE_GEOMETRY } from '../constants/htc-phase-change-geometry.constants';
import { HTC_REGIME } from '../constants/htc-regime.constants';
import type { HtcDraft } from '../types/htc-draft.type';
import { geometryTransferSide } from './geometry-transfer-side.mapper';
import { htcConvectionGeometryKey } from './htc-convection-geometry-key.mapper';

/** Backend geometry key for the current object shape and regime. */
export function htcCalculationGeometryKey(draft: HtcDraft): string {
  if (draft.fluidMode === 'solution' || draft.fluidMode === 'fluidized') return draft.geometry;
  if (isPhaseChangeKey(draft.geometry)) return draft.geometry;
  if (draft.regime === 'nucleate') return HTC_REGIME.nucleateGeometry;
  if (draft.regime === 'film') return filmKey(draft.geometry);
  if (draft.regime === 'condensation') return condensationKey(draft);
  return draft.geometry;
}

/** Correlation list key: convection follows velocity and surface temperature. */
export function htcCorrelationGeometryKey(draft: HtcDraft): string {
  const calculation = htcCalculationGeometryKey(draft);
  if (calculation !== draft.geometry) return calculation;
  if (draft.regime !== 'convection') return calculation;
  return htcConvectionGeometryKey(draft);
}

function filmKey(geometry: string): string {
  const mapped = HTC_PHASE_CHANGE_GEOMETRY.filmFromObject[
    geometry as keyof typeof HTC_PHASE_CHANGE_GEOMETRY.filmFromObject
  ];
  return mapped ?? HTC_PHASE_CHANGE_GEOMETRY.filmFallback;
}

function condensationKey(draft: HtcDraft): string {
  if (geometryTransferSide(draft.geometry) === 'internal') {
    return HTC_PHASE_CHANGE_GEOMETRY.condensationInternal;
  }
  const mapped = HTC_PHASE_CHANGE_GEOMETRY.condensationFromObject[
    draft.geometry as keyof typeof HTC_PHASE_CHANGE_GEOMETRY.condensationFromObject
  ];
  return mapped ?? HTC_PHASE_CHANGE_GEOMETRY.condensationExternalFallback;
}

function isPhaseChangeKey(geometry: string): boolean {
  return (HTC_PHASE_CHANGE_GEOMETRY.hiddenObjectKeys as readonly string[]).includes(geometry)
    && geometry !== HTC_REGIME.fluidizedGeometry;
}
