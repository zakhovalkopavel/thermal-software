import type { HtcRegime } from '../types/htc-regime.type';

export const HTC_REGIME = {
  options: [
    { value: 'convection', label: 'Convection' },
    { value: 'nucleate', label: 'Nucleate boiling' },
    { value: 'film', label: 'Film boiling' },
    { value: 'condensation', label: 'Condensation' },
  ] as const satisfies ReadonlyArray<{ value: HtcRegime; label: string }>,
  solutionOptions: [
    { value: 'convection', label: 'Convection' },
    { value: 'nucleate', label: 'Nucleate boiling' },
  ] as const,
  filmGeometries: [
    'film_boiling_horizontal_cylinder',
    'film_boiling_sphere',
    'film_boiling_vertical_plate',
  ] as const,
  condensationGeometries: [
    'condensation_vertical_plate',
    'condensation_horizontal_tube',
  ] as const,
  nucleateGeometry: 'pool_boiling',
  defaults: {
    nucleate: { geometry: 'pool_boiling', dims: {}, T_fluid_K: 373.15, T_surface_K: 385, w_m_s: 0 },
    film: {
      geometry: 'film_boiling_horizontal_cylinder',
      dims: { a: 0.01 },
      T_fluid_K: 373.15,
      T_surface_K: 500,
      w_m_s: 0,
    },
    condensation: {
      geometry: 'condensation_vertical_plate',
      dims: { b: 0.5 },
      T_fluid_K: 373.15,
      T_surface_K: 363.15,
      w_m_s: 0,
    },
    solutionNucleateSurface_K: 390,
  },
} as const;
