import type { NumberFieldSpec } from '../../../types/number-field-spec.type';
import type { CondensationFilmKey } from '../types/condensation-film-key.type';
import type { HtcFieldKey } from '../types/htc-field-key.type';
import type { FilmBoilingKey } from '../types/film-boiling-key.type';
import type { PoolBoilingKey } from '../types/pool-boiling-key.type';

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
  boilingMain: [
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
      helperText: 'Must be above T_sat',
    },
    { key: 'w_m_s', label: 'Velocity', unit: 'm/s', min: 0, helperText: 'Usually 0 for pool / film boiling' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  poolBoiling: [
    { key: 'T_sat_K', label: 'T_sat override', unit: 'K', min: 1, helperText: 'Default = fluid / saturation T' },
    { key: 'Csf', label: 'C_sf', helperText: 'Rohsenow; default water–copper polished 0.0128' },
    { key: 'Rp_um', label: 'R_p', unit: 'µm', min: 0, helperText: 'Default 1 µm' },
    { key: 'Ra_um', label: 'R_a', unit: 'µm', min: 0, helperText: 'Gorenflo; default 0.4 µm' },
    { key: 'alpha0_W_m2K', label: 'α₀', unit: 'W/(m²·K)', min: 0, helperText: 'Gorenflo; water default 5600' },
  ] satisfies NumberFieldSpec<PoolBoilingKey>[],
  filmBoiling: [
    { key: 'T_sat_K', label: 'T_sat override', unit: 'K', min: 1, helperText: 'Default = fluid / saturation T' },
    { key: 'emissivity', label: 'Emissivity', min: 0, max: 1, helperText: 'Optional Bromley radiation; omit to skip' },
  ] satisfies NumberFieldSpec<FilmBoilingKey>[],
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
