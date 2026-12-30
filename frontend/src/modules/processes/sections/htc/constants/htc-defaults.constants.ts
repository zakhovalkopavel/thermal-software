import type { BodyGeometryDraft } from '../types/body-geometry-draft.type';
import type { HtcDraft } from '../types/htc-draft.type';
import type { VelocitySweepDraft } from '../types/velocity-sweep-draft.type';
import { HTC_KOBASKO } from './htc-kobasko.constants';
import { HTC_PARTICLE_MATERIALS } from './htc-particle-materials.constants';
import { HTC_UI } from './htc-ui.constants';

const DRAFT: HtcDraft = {
  regime: 'convection',
  transferSide: 'internal',
  geometry: 'pipe_circular',
  dims: { a: 0.05 },
  fluidMode: 'mixture',
  fluidizedFluid: 'named',
  fluid: HTC_UI.defaultNamedFluid,
  liquidCompound: null,
  particleCompound: HTC_PARTICLE_MATERIALS.defaultSelection,
  particleOther: false,
  solutionSolute: 'NaCl',
  solutionMassPercent: 10,
  comparisonEnabled: false,
  comparisonSolute: 'KCl',
  comparisonMassPercent: 10,
  comparisonTemperature_K: null,
  composition: { N2: 0.72, CO2: 0.12, H2O: 0.1, O2: 0.06 },
  values: { T_fluid_K: 1200, T_surface_K: 800, w_m_s: 5, P_Pa: null, g_m_s2: null },
  condensation: {
    T_sat_K: null,
    rho_l: null,
    rho_v: null,
    mu_l: null,
    lambda_l: null,
    Cp_l: null,
    h_fg: null,
    G_kg_m2s: 200,
    x: 0.5,
    Pc_Pa: null,
    eta_f: null,
    lambda_f: null,
  },
  poolBoiling: {
    T_sat_K: null,
    Csf: null,
    Rp_um: null,
    Ra_um: null,
    alpha0_W_m2K: null,
  },
  copperCylinder: false,
  filmBoiling: {
    T_sat_K: null,
    emissivity: null,
    sigma: null,
  },
  flowBoiling: {
    G_kg_m2s: 400,
    x: 0.3,
    q_W_m2: 50000,
    F_fl: null,
  },
  flowBoilingHorizontal: true,
  fluidizedBed: {
    alpha_mf: 0.45,
    C_A: null,
  },
  forceRegime: '',
  preferredCorrelation: '',
  isHeating: false,
  compareAll: false,
  compareKeys: [],
  surfaceMaterial: 'aisi_304',
  surfaceMaterialKind: 'metal',
  emissivity: null,
  surfaceFactorGamma: null,
  T_initial_K: HTC_KOBASKO.defaultInitialTemperature_K,
  partRadius_m: HTC_KOBASKO.defaultPartRadius_m,
  enclosureGeometry: 'cylinder',
  enclosureDims: { a: 0.05, b: 0.2, c: null },
  enclosureVolume_m3: null,
  enclosureArea_m2: null,
  wallCondition: '',
  heatedWall: '',
};

const SWEEP: VelocitySweepDraft = {
  from_m_s: HTC_UI.sweep.defaultFrom_m_s,
  to_m_s: HTC_UI.sweep.defaultTo_m_s,
  points: HTC_UI.sweep.defaultPoints,
};

const BODY: BodyGeometryDraft = {
  geometry: 'cylinder',
  dims: { a: 0.05, b: 0.2, c: null },
  h: null,
};

/** Flue gas in a circular pipe (composition of the Swagger example). */
export const HTC_DEFAULTS = { draft: DRAFT, sweep: SWEEP, body: BODY };
