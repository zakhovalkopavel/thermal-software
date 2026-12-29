import type { NumberFieldSpec } from '../../../types/number-field-spec.type';
import type { CondensationFilmKey } from '../types/condensation-film-key.type';
import type { HtcFieldKey } from '../types/htc-field-key.type';
import type { FilmBoilingKey } from '../types/film-boiling-key.type';
import type { PoolBoilingKey } from '../types/pool-boiling-key.type';
import type { FlowBoilingKey } from '../types/flow-boiling-key.type';
import type { FluidizedBedKey } from '../types/fluidized-bed-key.type';
import { HTC_UI } from './htc-ui.constants';

/** Limits follow DimensionlessInputDto. */
export const HTC_FIELDS = {
  main: [
    { key: 'T_fluid_K', label: 'Fluid temperature', unit: 'K', min: 1, required: true },
    { key: 'T_surface_K', label: 'Surface temperature', unit: 'K', min: 1, helperText: 'Needed for Gr and Ra' },
    { key: 'w_m_s', label: HTC_UI.flowVelocityLabel, unit: 'm/s', min: 0, helperText: '0 = natural convection' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  medium: [
    { key: 'T_fluid_K', label: 'Fluid temperature', unit: 'K', min: 1, required: true },
    { key: 'w_m_s', label: HTC_UI.flowVelocityLabel, unit: 'm/s', min: 0, helperText: '0 = natural convection' },
    { key: 'P_Pa', label: 'Pressure', unit: 'Pa', min: 1, helperText: 'Default 101325 Pa' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  surfaceTemperature: [
    { key: 'T_surface_K', label: 'Surface temperature', unit: 'K', min: 1, helperText: 'Needed for Gr, Ra, boiling, condensation and gas radiation' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  fluidizedMedium: [
    { key: 'T_fluid_K', label: 'Fluid temperature', unit: 'K', min: 1, required: true },
    { key: 'w_m_s', label: HTC_UI.flowVelocityLabel, unit: 'm/s', min: 0, required: true, helperText: 'Superficial velocity through the bed' },
    { key: 'P_Pa', label: 'Pressure', unit: 'Pa', min: 1, helperText: 'Default 101325 Pa' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  /** Solution mode: bath / wall temperatures only. Velocity stays 0. */
  solutionMain: [
    { key: 'T_fluid_K', label: 'Bath temperature', unit: 'K', min: 1, required: true },
    { key: 'T_surface_K', label: 'Surface temperature', unit: 'K', min: 1, required: true, helperText: 'Needed for Gr, Ra, and nucleate boiling' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  solutionMedium: [
    { key: 'T_fluid_K', label: 'Bath temperature', unit: 'K', min: 1, required: true },
    { key: 'P_Pa', label: 'Pressure', unit: 'Pa', min: 1, helperText: 'Default 101325 Pa' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  /** Main fields when the regime is condensation — T_fluid is Tₛₐₜ by default. */
  condensationMain: [
    {
      key: 'T_fluid_K',
      label: 'Saturation temperature',
      unit: 'K',
      min: 1,
      required: true,
      helperText: 'Used as Tₛₐₜ unless overridden below',
    },
    {
      key: 'T_surface_K',
      label: 'Wall temperature',
      unit: 'K',
      min: 1,
      required: true,
      helperText: 'Must be below Tₛₐₜ',
    },
    { key: 'w_m_s', label: HTC_UI.flowVelocityLabel, unit: 'm/s', min: 0, helperText: 'Usually 0 for film condensation' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  advanced: [
    { key: 'g_m_s2', label: 'Gravity', unit: 'm/s²', min: 0, helperText: 'Default 9.80665 m/s²' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  boilingMain: [
    {
      key: 'T_fluid_K',
      label: 'Saturation temperature',
      unit: 'K',
      min: 1,
      required: true,
      helperText: 'Used as Tₛₐₜ unless overridden below',
    },
    {
      key: 'T_surface_K',
      label: 'Wall temperature',
      unit: 'K',
      min: 1,
      required: true,
      helperText: 'Must be above Tₛₐₜ',
    },
    { key: 'w_m_s', label: HTC_UI.flowVelocityLabel, unit: 'm/s', min: 0, helperText: 'Usually 0 for pool / film boiling' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
  poolBoiling: [
    { key: 'T_sat_K', label: 'Tₛₐₜ override', unit: 'K', min: 1, helperText: 'Default = boiling point at pressure' },
    { key: 'Csf', label: 'C_sf', helperText: 'Rohsenow; default water–copper polished 0.0128' },
    { key: 'Rp_um', label: 'R_p', unit: 'µm', min: 0, helperText: 'Default 1 µm' },
    { key: 'Ra_um', label: 'R_a', unit: 'µm', min: 0, helperText: 'Gorenflo; default 0.4 µm' },
    { key: 'alpha0_W_m2K', label: 'α₀', unit: 'W/(m²·K)', min: 0, helperText: 'Gorenflo; water default 5600' },
  ] satisfies NumberFieldSpec<PoolBoilingKey>[],
  filmBoiling: [
    { key: 'T_sat_K', label: 'Tₛₐₜ override', unit: 'K', min: 1, helperText: 'Default = boiling point at pressure' },
    { key: 'emissivity', label: 'Emissivity', min: 0, max: 1, helperText: 'Optional Bromley radiation; omit to skip' },
    { key: 'sigma', label: 'σ', unit: 'N/m', min: 0, helperText: 'Berenson plate; water auto-fills' },
  ] satisfies NumberFieldSpec<FilmBoilingKey>[],
  condensationFilm: [
    { key: 'T_sat_K', label: 'Tₛₐₜ override', unit: 'K', min: 1, helperText: 'Default = fluid / saturation T' },
    { key: 'rho_l', label: 'ρ_l', unit: 'kg/m³', min: 0 },
    { key: 'rho_v', label: 'ρ_v', unit: 'kg/m³', min: 0 },
    { key: 'mu_l', label: 'μ_l', unit: 'Pa·s', min: 0 },
    { key: 'lambda_l', label: 'λ_l', unit: 'W/(m·K)', min: 0 },
    { key: 'Cp_l', label: 'Cₚ,ₗ', unit: 'J/(kg·K)', min: 0 },
    { key: 'h_fg', label: 'h_fg', unit: 'J/kg', min: 0 },
    { key: 'G_kg_m2s', label: 'G', unit: 'kg/(m²·s)', min: 0, helperText: 'In-tube condensation mass flux' },
    { key: 'x', label: 'x', min: 0, max: 1, helperText: 'In-tube quality' },
    { key: 'Pc_Pa', label: 'p_c', unit: 'Pa', min: 0, helperText: 'Shah; water auto-fills' },
    { key: 'eta_f', label: 'η_f', min: 0, max: 1, helperText: 'Optional. Empty uses λ_f and Incropera (3.96)' },
    { key: 'lambda_f', label: 'λ_f', unit: 'W/(m·K)', min: 0, helperText: 'Fin conductivity when η_f is empty' },
  ] satisfies NumberFieldSpec<CondensationFilmKey>[],
  flowBoiling: [
    { key: 'G_kg_m2s', label: 'G', unit: 'kg/(m²·s)', min: 0, required: true },
    { key: 'x', label: 'x', min: 0, max: 1, required: true },
    { key: 'q_W_m2', label: 'q', unit: 'W/m²', min: 0, required: true },
    { key: 'F_fl', label: 'F_fl', min: 0, helperText: 'Kandlikar; water default 1' },
  ] satisfies NumberFieldSpec<FlowBoilingKey>[],
  fluidizedBed: [
    {
      key: 'alpha_mf',
      label: 'α_mf',
      min: 0,
      max: 1,
      required: true,
      helperText: 'Bed void fraction at minimum fluidization. Default 0.45. Used by M5 eq. (2a)',
    },
    {
      key: 'U_mf_m_s',
      label: 'U_mf',
      unit: 'm/s',
      min: 0,
      helperText: 'Minimum fluidization velocity. Optional; computed from M5 eq. (2a) when empty',
    },
    { key: 'C_A', label: 'C_A', min: 0, helperText: 'Optional accommodation constant for VDI M5; named gases are looked up' },
  ] satisfies NumberFieldSpec<FluidizedBedKey>[],
  flowBoilingMain: [
    { key: 'T_fluid_K', label: 'Saturation temperature', unit: 'K', min: 1, required: true },
    { key: 'w_m_s', label: HTC_UI.flowVelocityLabel, unit: 'm/s', min: 0, helperText: 'Optional; mass flux G is the flow-boiling input' },
  ] satisfies NumberFieldSpec<HtcFieldKey>[],
};
