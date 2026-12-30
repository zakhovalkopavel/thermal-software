import { HTC_REGIME } from '../constants/htc-regime.constants';
import { HTC_UI } from '../constants/htc-ui.constants';
import type { HtcDraft } from '../types/htc-draft.type';
import type { HtcRegime } from '../types/htc-regime.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import { geometryTransferSide } from './geometry-transfer-side.mapper';
import { htcObjectGeometry } from './htc-object-geometry.mapper';
import { snapHtcAutoselectKelvin } from './snap-htc-autoselect-kelvin.mapper';

const WATER = {
  source: 'compound' as const,
  id: 'water',
  label: 'water',
  formula: 'H2O',
  displayFormula: 'H2O',
  cas: null,
};

/** Applies temperatures and fluid defaults for the selected HTC regime. */
export function applyHtcRegime(
  draft: HtcDraft,
  regime: HtcRegime,
  unit: HtcTemperatureUnit = HTC_UI.defaultTemperatureUnit,
): HtcDraft {
  const next = applyHtcRegimeGeometry(draft, regime, unit);
  return { ...next, transferSide: geometryTransferSide(next.geometry) };
}

function applyHtcRegimeGeometry(
  draft: HtcDraft,
  regime: HtcRegime,
  unit: HtcTemperatureUnit,
): HtcDraft {
  const preferredCorrelation = '';
  if (draft.fluidMode === 'fluidized') {
    return {
      ...draft,
      regime: 'convection',
      geometry: HTC_REGIME.fluidizedGeometry,
      dims: { a: draft.dims.a ?? HTC_UI.fluidizedParticleDiameter_m },
      preferredCorrelation,
    };
  }
  if (draft.fluidMode === 'solution') {
    const solutionRegime = regime === 'nucleate' ? 'nucleate' : 'convection';
    return {
      ...draft,
      regime: solutionRegime,
      geometry: 'vertical_plate',
      dims: { ...draft.dims, b: draft.dims.b ?? HTC_UI.solutionPlateHeight_m },
      preferredCorrelation,
      values: {
        ...draft.values,
        w_m_s: 0,
        T_surface_K: snapHtcAutoselectKelvin(
          solutionRegime === 'nucleate' ? HTC_REGIME.defaults.solutionNucleateSurface_K : HTC_UI.solutionSurface_K,
          unit,
        ),
        T_fluid_K:
          draft.values.T_fluid_K == null
            ? snapHtcAutoselectKelvin(HTC_UI.solutionBath_K, unit)
            : draft.values.T_fluid_K,
      },
    };
  }
  const object = htcObjectGeometry(draft);
  if (regime === 'nucleate') {
    const next = HTC_REGIME.defaults.nucleate;
    return {
      ...draft,
      ...object,
      regime,
      preferredCorrelation,
      fluidMode: 'liquid',
      liquidCompound: draft.liquidCompound ?? WATER,
      values: {
        ...draft.values,
        T_fluid_K: snapHtcAutoselectKelvin(next.T_fluid_K, unit),
        T_surface_K: snapHtcAutoselectKelvin(next.T_surface_K, unit),
        w_m_s: next.w_m_s,
      },
    };
  }
  if (regime === 'film') {
    const next = HTC_REGIME.defaults.film;
    return {
      ...draft,
      ...object,
      regime,
      preferredCorrelation,
      fluidMode: 'liquid',
      liquidCompound: draft.liquidCompound ?? WATER,
      values: {
        ...draft.values,
        T_fluid_K: snapHtcAutoselectKelvin(next.T_fluid_K, unit),
        T_surface_K: snapHtcAutoselectKelvin(next.T_surface_K, unit),
        w_m_s: next.w_m_s,
      },
    };
  }
  if (regime === 'condensation') {
    const next = HTC_REGIME.defaults.condensation;
    return {
      ...draft,
      ...object,
      regime,
      preferredCorrelation,
      fluidMode: 'liquid',
      liquidCompound: draft.liquidCompound ?? WATER,
      values: {
        ...draft.values,
        T_fluid_K: snapHtcAutoselectKelvin(next.T_fluid_K, unit),
        T_surface_K: snapHtcAutoselectKelvin(next.T_surface_K, unit),
        w_m_s: next.w_m_s,
      },
    };
  }
  return {
    ...draft,
    ...object,
    regime: 'convection',
    preferredCorrelation,
  };
}
