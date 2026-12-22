import type { NumberFieldSpec } from '../../../types/number-field-spec.type';
import type { CondensationFilmKey } from '../types/condensation-film-key.type';
import type { HtcFieldKey } from '../types/htc-field-key.type';

/** Limits follow DimensionlessInputDto. */
export const HTC_FIELDS = {
  main: [
    { key: 'T_fluid_K', label: 'Fluid temperature', unit: 'K', min: 1, required: true },
    { key: 'T_surface_K', label: 'Surface temperature', unit: 'K', min: 1, helperText: 'Needed for Gr and Ra' },
    { key: 'w_m_s', label: 'Velocity', unit: 'm/s', min: 0, helperText: '0 = natural convection' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  /** Solution mode: bath / wall temperatures only. Velocity stays 0. */
  solutionMain: [
    { key: 'T_fluid_K', label: 'Bath temperature', unit: 'K', min: 1, required: true },
    { key: 'T_surface_K', label: 'Surface temperature', unit: 'K', min: 1, required: true, helperText: 'Needed for Gr, Ra, and nucleate boiling' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  /** Main fields when geometry is condensation_* — T_fluid is T_sat by default. */
  condensationMain: [
    {
      key: 'T_fluid_K',
      label: 'Saturation temperature',
      unit: 'K',
      min: 1,
      required: true,
      helperText: 'Used as T_sat unless overridden below',
    },
    {
      key: 'T_surface_K',
      label: 'Wall temperature',
      unit: 'K',
      min: 1,
      required: true,
      helperText: 'Must be below T_sat',
    },
    { key: 'w_m_s', label: 'Velocity', unit: 'm/s', min: 0, helperText: 'Usually 0 for film condensation' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  advanced: [
    { key: 'P_Pa', label: 'Pressure', unit: 'Pa', min: 1, helperText: 'Default 101325 Pa' },
    { key: 'g_m_s2', label: 'Gravity', unit: 'm/s²', min: 0, helperText: 'Default 9.80665 m/s²' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  condensationFilm: [
    { key: 'T_sat_K', label: 'T_sat override', unit: 'K', min: 1, helperText: 'Default = fluid / saturation T' },
    { key: 'rho_l', label: 'ρ_l', unit: 'kg/m³', min: 0 },
    { key: 'rho_v', label: 'ρ_v', unit: 'kg/m³', min: 0 },
    { key: 'mu_l', label: 'μ_l', unit: 'Pa·s', min: 0 },
    { key: 'lambda_l', label: 'λ_l', unit: 'W/(m·K)', min: 0 },
    { key: 'Cp_l', label: 'Cₚ,ₗ', unit: 'J/(kg·K)', min: 0 },
    { key: 'h_fg', label: 'h_fg', unit: 'J/kg', min: 0 },
  ] satisfies NumberFieldSpec<CondensationFilmKey>[],
};
