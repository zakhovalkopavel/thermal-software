import { molarMassTableGramsPerMol } from '../../../common/chemistry';
import { ViscosityModel } from '../enums/viscosity-model.enum';

/**
 * Glass Viscosity Model Coefficients
 *
 * Contains ONLY published, validated regression coefficients.
 * Previous file had 9 fake/wrong VFT parameter sets — removed 2026-03-06.
 * See docs/algorithms/glass-viscosity/VISCOSITY_PARAMETERS_AUDIT.md for audit.
 * See docs/algorithms/glass-viscosity/IMPLEMENTATION_PLAN.md for replacement strategy.
 *
 * Implemented models:
 *   1. Lakatos 1976  — isokom regression for soda-lime-silica (SiO₂ 60–77%, Na₂O 10–17%)
 *   2. Fluegel 2007  — polynomial regression for broad silicate glass space
 *   3. Hetherington 1964 — fixed Arrhenius for pure fused silica (SiO₂ > 99%)
 */

// ─────────────────────────────────────────────────────────────────────────────
// 1. LAKATOS 1976
//
// Source: shared/sources/lakatos_ocr/page_001_table_007.csv
// Formula: T(v) = C₀(v) + Σ Cᵢ(v)·xᵢ + C_B2O3²(v)·x_B2O3²
// where xᵢ = parts of component i per 100 parts of SiO₂ by weight
// Output: temperature in °C at log η = v (poise).
// Convert poise to Pa·s before VTF fitting: subtract 1 from the exponent.
// ─────────────────────────────────────────────────────────────────────────────

/** Lakatos 1976 isokom regression coefficients.
 *  Rows = components; columns = [constant, logEta2_poise, logEta4_poise, logEta6_poise].
 *  SiO₂ is the reference component and does NOT appear here.
 *  B₂O₃ has an additional quadratic term (last row).
 */
export const LAKATOS_1976_COEFFICIENTS = {
  /** Constant term for each viscosity level */
  constant: { v2: 1847.8, v4: 1249.7, v6: 962.9 },

  /** Per-component linear coefficients (°C per part per 100 parts SiO₂) */
  components: {
    Al2O3: { v2: 8.32,   v4: 5.23,   v6: 4.01  },
    Na2O:  { v2: -12.65, v4: -9.19,  v6: -7.06 },
    K2O:   { v2: -5.93,  v4: -4.17,  v6: -3.53 },
    Li2O:  { v2: -35.54, v4: -30.04, v6: -26.45 },
    CaO:   { v2: -11.27, v4: -3.99,  v6: -0.74 },
    MgO:   { v2: -5.87,  v4: -0.12,  v6:  0.91 },
    BaO:   { v2: -5.67,  v4: -3.04,  v6: -1.88 },
    ZnO:   { v2: -5.37,  v4: -1.88,  v6: -0.71 },
    PbO:   { v2: -4.85,  v4: -3.17,  v6: -2.24 },
    B2O3:  { v2: -21.62, v4: -11.97, v6: -6.42 }, // linear term
  } as const,

  /** B₂O₃ quadratic self-interaction (°C per (parts/100 SiO₂)²) */
  B2O3_quadratic: { v2: 0.5122, v4: 0.3182, v6: 0.19 },

  /** Lakatos outputs are in LOG POISE.  Subtract 1 to convert to log Pa·s. */
  outputUnit: 'log_poise' as const,

  /** Valid composition range for Lakatos model (wt%) */
  validityBounds: {
    SiO2:  { min: 50,  max: 77  }, // SiO₂ must be present as reference
    Na2O:  { min: 10,  max: 17  }, // Na₂O always present in training data
    Al2O3: { min: 0,   max: 8.26 },
    K2O:   { min: 0,   max: 8.70 },
    Li2O:  { min: 0,   max: 3.00 },
    CaO:   { min: 4.48,max: 13.32 },
    MgO:   { min: 0,   max: 6.00 },
    BaO:   { min: 0,   max: 16.54 },
    ZnO:   { min: 0,   max: 9.39 },
    PbO:   { min: 0,   max: 12.22 },
    B2O3:  { min: 0,   max: 14.37 },
  },

  reference: 'Lakatos, T.; Johansson, L-G.; Simmingskőld, B. (1976). "Viscosity-temperature relations in glasses composed of SiO₂-Al₂O₃-Na₂O-K₂O-Li₂O-CaO-MgO-BaO-ZnO-PbO-B₂O₃." August 1976 supplement.',
  accuracy: 'σ = 4.63°C at log η 1 Pa·s, 3.34°C at log η 3 Pa·s, 3.14°C at log η 5 Pa·s',
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// 1b. LAKATOS 1976 — DIRECT VTF COEFFICIENT APPROACH (Table 6)
//
// Source: shared/sources/lakatos_ocr/page_002_table_006.csv
//
// Alternative to Table 7: regress VTF constants B, A, T₀ directly from
// composition instead of going through three isokom temperatures.
//
// IMPORTANT — non-standard equation form used by Lakatos for this table:
//   T [°C] = B_vtf / (log η [poise] + A_vtf) + T0_vtf
//
// This differs from the standard log η = A + B/(T - T₀) convention:
//   • The argument of log η is in POISE (not Pa·s)
//   • '+A_vtf' in the denominator (not '−T₀' subtracted from T)
//   • The inversion gives T directly (not log η)
//
// The composition encoding is the SAME as Table 7: parts per 100 parts SiO₂.
// ─────────────────────────────────────────────────────────────────────────────

/** Lakatos 1976 direct VTF regression coefficients (Table 6).
 *  For each of B, A, T₀: apply Σ coeff_i · x_i where x_i = parts per 100 SiO₂.
 *  Then use: T [°C] = B_vtf / (log η [poise] + A_vtf) + T0_vtf
 */
export const LAKATOS_1976_DIRECT_VTF_COEFFICIENTS = {
  /** Per-component coefficients for VTF constant B (K·poise-scale) */
  B: {
    constant: 6237.013,
    Al2O3:    15.21,
    Na2O:    -66.01,
    K2O:      -5.41,
    Li2O:   -115.18,
    CaO:     -60.63,
    MgO:      56.21,
    BaO:     -21.03,
    ZnO:      -3.76,
    PbO:     -25.44,
    B2O3:   -155.11,   // linear term
    B2O3_sq:   4.0999, // quadratic term
  },
  /** Per-component coefficients for VTF constant A (dimensionless, poise-scale) */
  A: {
    constant:  1.713,
    Al2O3:    -0.0087,
    Na2O:     -0.0162,
    K2O:       0.0066,
    Li2O:     -0.0318,
    CaO:       0.0064,
    MgO:       0.0589,
    BaO:       0.0026,
    ZnO:       0.016,
    PbO:      -0.005,
    B2O3:     -0.0465,  // linear term
    B2O3_sq:   0.001627, // quadratic term
  },
  /** Per-component coefficients for VTF constant T₀ (°C) */
  T0: {
    constant: 149.4,
    Al2O3:      1.4,
    Na2O:       0.5,
    K2O:       -2.36,
    Li2O:     -13.29,
    CaO:        7.71,
    MgO:       -2.12,
    BaO:        1.09,
    ZnO:        0.96,
    PbO:        0.82,
    B2O3:      12.03,   // linear term
    B2O3_sq:   -0.2765, // quadratic term
  },

  /**
   * Equation form:  T [°C] = B_vtf / (log η [poise] + A_vtf) + T0_vtf
   * Inversion:      log η [poise] = B_vtf / (T - T0_vtf) - A_vtf
   * To convert log η [poise] → log η [Pa·s]: subtract 1.
   */
  equationNote: 'T = B/(log_eta_poise + A) + T0  — Lakatos Table 6 convention (poise scale)',

  reference: 'Lakatos, T.; Johansson, L-G.; Simmingskőld, B. (1976). Table 6: Direct VTF constant regression.',
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// 2. FLUEGEL 2007
//
// Source: shared/sources/fluegel_2007/Fluegel_table4.csv  (log η 1.5 Pa·s)
//         shared/sources/fluegel_2007/Fluegel_table5.csv  (log η 6.6 Pa·s)
//         shared/sources/fluegel_2007/Fluegel_table6.csv  (log η 12.0 Pa·s)
//         shared/sources/fluegel_2007/Fluegel_table3.csv  (per-component max bounds)
// Formula (Eq. 2 in paper):
//   T(v) = b₀ + Σᵢ bᵢ·Cᵢ + Σᵢ bᵢᵢ·Cᵢ² + Σᵢ bᵢᵢᵢ·Cᵢ³ + Σᵢ<ⱼ bᵢⱼ·CᵢCⱼ + ...
// where Cᵢ = mol% of component i in the full glass (SiO₂ included in denominator)
// SiO₂ is NOT a regression variable (it is the balance); set C_SiO₂ = 0.
// Outputs are already in log Pa·s — no unit conversion needed.
// ─────────────────────────────────────────────────────────────────────────────

/** Fluegel 2007 regression coefficients for log η = 1.5 Pa·s (Table 4).
 *  All Cᵢ are in mol% (full denominator including SiO₂). */
export const FLUEGEL_2007_T1_5 = {
  constant: 1824.497,
  linear: {
    Al2O3: 19.341,
    B2O3: -22.347,
    BaO: -18.931,
    Bi2O3: -42.416,
    CaO: -17.453,
    CeO2: -22.418,
    Cl: -8.563,
    CuO: -30.913,
    F: -11.739,
    Fe2O3: -13.611,
    K2O: -31.907,
    Li2O: -30.336,
    MgO: -5.038,
    MnO2: -17.050,
    Na2O: -30.610,
    Nd2O3: -39.662,
    PbO: -21.349,
    SO3: -13.908,
    SrO: -17.292,
    ThO2: -17.185,
    TiO2: -10.323,
    UO2: -17.672,
    V2O5: -21.727,
    ZnO: -6.280,
    ZrO2:  10.173,
  },
  quadratic: {
    B2O3:  0.60376,
    CaO:   0.12038,
    K2O:   0.61234,
    Li2O:  0.22499,
    Na2O:  0.27887,
  },
  cubic: {
    K2O:  -0.006662,
  },
  cross: {
    'K2O*MgO':          0.59449,
    'B2O3*Na2O':        -0.28237,
    'B2O3*K2O':         -0.2789,
    'B2O3*Li2O':        -0.16843,
    'Al2O3*Na2O':       -0.23085,
    'Al2O3*Li2O':       -0.38421,
    'Al2O3*MgO':        -0.44589,
    'Al2O3*CaO':        -0.93909,
    'Na2O*K2O':         0.58773,
    'Na2O*Li2O':        0.20691,
    'Na2O*CaO':         0.19254,
    'K2O*Li2O':         0.24924,
    'K2O*CaO':          0.29628,
    'MgO*CaO':          -0.17394,
  },
  cross3: {
    'Al2O3*Na2O*CaO':   0.03362,
  },
} as const;

/** Fluegel 2007 regression coefficients for log η = 6.6 Pa·s (Table 5). */
export const FLUEGEL_2007_T6_6 = {
  constant: 939.479,
  linear: {
    Al2O3:  5.812,
    B2O3:  -4.366,
    BaO:   -3.385,
    CaO:   -1.791,
    F:     -9.328,
    Fe2O3: -11.013,
    K2O:   -20.659,
    Li2O:  -25.075,
    MgO:    0.93,
    Na2O:  -19.051,
    P2O5:  14.857,
    PbO:   -8.871,
    SrO:   -2.191,
    TiO2:  -2.862,
    ZnO:   -1.065,
    ZrO2:  12.425,
  },
  quadratic: {
    B2O3: -0.17367,
    K2O:   0.58116,
    Li2O:  0.46012,
    Na2O:  0.32209,
  },
  cubic: {
    K2O:  -0.009370,
    Na2O: -0.002080,
  },
  cross: {
    'B2O3*Na2O':        0.32005,
    'B2O3*K2O':         0.42514,
    'B2O3*Li2O':        0.39626,
    'B2O3*CaO':        -0.24066,
    'Al2O3*Na2O':       0.08442,
    'Al2O3*K2O':        0.48055,
    'Na2O*K2O':         0.15519,
    'Na2O*Li2O':        0.20781,
    'Na2O*CaO':         0.09392,
    'K2O*Li2O':         0.46938,
    'K2O*MgO':          0.26354,
    'K2O*CaO':          0.47564,
    'MgO*CaO':         -0.15553,
  },
  cross3: {
    'B2O3*Al2O3*Na2O': -0.033573,
    'Al2O3*Na2O*CaO':  -0.006780,
    'Na2O*MgO*CaO':    -0.012589,
  },
} as const;

/** Fluegel 2007 regression coefficients for log η = 12.0 Pa·s (Table 6). */
export const FLUEGEL_2007_T12 = {
  constant: 624.829,
  linear: {
    Al2O3:  4.929,
    B2O3:  -1.121,
    BaO:   -1.110,
    CaO:    6.84,
    F:     -8.123,
    Fe2O3: -8.453,
    K2O:   -12.460,
    Li2O:  -11.571,
    MgO:    1.141,
    Na2O:  -12.854,
    PbO:   -4.349,
    SrO:    1.388,
    TiO2:   3.864,
    ZrO2:   8.927,
  },
  quadratic: {
    CaO:  -0.08269,
    K2O:   0.39706,
    Li2O:  0.27802,
    Na2O:  0.35785,
  },
  cubic: {
    K2O:  -0.005382,
    Li2O: -0.002576,
    Na2O: -0.004179,
  },
  cross: {
    'B2O3*Na2O':        0.38413,
    'B2O3*CaO':        -0.20958,
    'B2O3*Al2O3':      -0.33380,
    'Al2O3*CaO':       -0.13741,
    'Na2O*K2O':         0.06169,
    'Na2O*Li2O':        0.08558,
    'Na2O*CaO':        -0.10283,
    'K2O*Li2O':         0.17538,
    'K2O*MgO':          0.27425,
    'K2O*CaO':          0.2247,
    'MgO*CaO':         -0.21563,
    'CaO*Li2O':        -0.88170,
  },
  cross3: {
    'Al2O3*Na2O*CaO':   0.013868,
  },
} as const;

/** Maximum allowable component concentrations (mol%) for Fluegel 2007 validity.
 *  Source: shared/sources/fluegel_2007/Fluegel_table3.csv
 *  Format: [max at log η 1.5, max at log η 6.6, max at log η 12.0] */
export const FLUEGEL_2007_BOUNDS = {
  Ag2O:   [ 0.0003, 0.0,    0.0    ],
  Al2O3:  [11.3,   12.7,   10.0   ],
  As2O3:  [ 0.11,   0.11,   0.11  ],
  B2O3:   [18.15,  16.97,  16.97  ],
  BaO:    [10.0,    8.0,   19.2   ],
  Bi2O3:  [ 2.83,   0.0,    0.0   ],
  CaO:    [33.47,  33.1,   50.14  ],
  CdO:    [ 0.13,   0.0,    0.0   ],
  CeO2:   [ 3.21,   0.3,    0.3   ],
  Cl:     [ 1.48,   0.0,    0.0   ],
  Co3O4:  [ 0.05,   0.05,   0.05  ],
  Cr2O3:  [ 0.35,   0.16,   0.16  ],
  Cs2O:   [ 0.26,   0.0,    0.0   ],
  CuO:    [ 2.54,   0.0,    0.0   ],
  Eu2O3:  [ 0.86,   0.0,    0.0   ],
  F:      [10.31,  10.31,   4.55  ],
  Fe2O3:  [ 6.99,   2.15,   0.57  ],
  Ga2O3:  [ 1.1,    0.0,    0.0   ],
  Gd2O3:  [ 1.54,   0.0,    0.0   ],
  I:      [ 0.08,   0.0,    0.0   ],
  K2O:    [41.67,  30.0,   34.05  ],
  La2O3:  [ 0.42,   0.0,    0.0   ],
  Li2O:   [35.9,   33.3,   45.0   ],
  MgO:    [16.9,   20.0,   16.61  ],
  MnO2:   [ 3.43,   0.18,   0.18  ],
  MoO3:   [ 0.33,   0.0,    0.0   ],
  Na2O:   [44.0,   42.0,   42.0   ],
  Nb2O5:  [ 0.01,   0.0,    0.0   ],
  Nd2O3:  [ 1.78,   0.0,    0.0   ],
  NiO:    [ 1.87,   0.0,    0.0   ],
  P2O5:   [ 4.64,   0.85,   0.0   ],
  PbO:    [49.96,  50.0,   56.0   ],
  PdO:    [ 0.001,  0.0,    0.0   ],
  Pr2O3:  [ 0.0005, 0.0,    0.0   ],
  Rb2O:   [ 0.001,  0.0,    0.0   ],
  ReO2:   [ 0.03,   0.0,    0.0   ],
  Rh2O3:  [ 0.001,  0.0,    0.0   ],
  RuO2:   [ 0.002,  0.0,    0.0   ],
  Sb2O3:  [ 0.17,   0.17,   0.17  ],
  Se:     [ 0.02,   0.02,   0.02  ],
  Sm2O3:  [ 0.87,   0.0,    0.0   ],
  SnO2:   [ 1.83,   0.27,   0.0   ],
  SO3:    [ 1.24,   0.32,   0.33  ],
  SrO:    [ 7.37,   7.37,  18.02  ],
  TeO2:   [ 0.001,  0.0,    0.0   ],
  ThO2:   [ 1.46,   0.0,    0.0   ],
  TiO2:   [ 9.26,   3.29,  25.0   ],
  UO2:    [ 4.19,   0.0,    0.0   ],
  V2O5:   [ 2.13,   0.0,    0.0   ],
  WO3:    [ 0.04,   0.0,    0.0   ],
  Y2O3:   [ 0.91,   0.0,    0.0   ],
  ZnO:    [ 5.19,   8.0,    2.81  ],
  ZrO2:   [ 9.78,   2.77,   1.76  ],
  SiO2_min: [42.62, 42.62,  41.40 ],  // mol% SiO₂ minimum
  SiO2_max: [89.2,  87.10,  91.97 ],  // mol% SiO₂ maximum
} as const;

/** Molar masses (g/mol) for wt% → mol% conversion — values from COMPOUND_LIBRARY */
export const MOLAR_MASSES: Record<string, number> = molarMassTableGramsPerMol([
  // ── Major glass-forming / modifying oxides ────────────────────────────────
  'SiO2', 'Al2O3', 'B2O3', 'P2O5',
  // ── Alkali oxides ─────────────────────────────────────────────────────────
  'Li2O', 'Na2O', 'K2O', 'Cs2O', 'Rb2O',
  // ── Alkaline-earth oxides ─────────────────────────────────────────────────
  'MgO', 'CaO', 'SrO', 'BaO',
  // ── Transition-metal oxides ───────────────────────────────────────────────
  'TiO2', 'ZrO2', 'MnO2', 'Fe2O3', 'Co3O4', 'NiO', 'CuO', 'ZnO',
  'Ga2O3', 'Nb2O5', 'MoO3', 'RuO2', 'Rh2O3', 'PdO', 'SnO2', 'Sb2O3',
  'TeO2', 'ReO2', 'WO3',
  // ── Post-transition / main-group oxides ───────────────────────────────────
  'PbO', 'Bi2O3',
  // ── Rare-earth oxides ─────────────────────────────────────────────────────
  'La2O3', 'CeO2', 'Pr2O3', 'Nd2O3', 'Sm2O3', 'Eu2O3', 'Gd2O3', 'Y2O3',
  // ── Actinide oxides ───────────────────────────────────────────────────────
  'ThO2', 'UO2',
  // ── Other / halides / chalcogenides ───────────────────────────────────────
  'As2O3', 'V2O5', 'Cr2O3', 'CdO', 'Ag2O', 'F', 'Cl', 'SO3',
  'Se', 'I',
  // ── Slag / mould-flux fluorides (model selection + Nakamoto remap) ────────
  'CaF2', 'NaF', 'KF', 'LiF', 'MgF2', 'AlF3',
]);

// ─────────────────────────────────────────────────────────────────────────────
// 3. HETHERINGTON 1964 — pure fused silica
//
// Source: Hetherington, G.; Jack, K.H.; Kennedy, J.C. (1964).
//   "The Viscosity of Vitreous Silica." Physics and Chemistry of Glasses 5(5):130–136.
// Formula: log₁₀(η [Pa·s]) = A + B/T  where T is in KELVIN (Arrhenius, not VFT)
// Valid: SiO₂ > 99 wt%, T = 1100–2300°C
// Note: T₀ = 0 (simple Arrhenius — no Vogel term).
// ─────────────────────────────────────────────────────────────────────────────

export const HETHERINGTON_1964 = {
  /** Pre-exponential constant (dimensionless) */
  A: -3.905,
  /** Activation energy / R in Kelvin */
  B: 31400,
  /** Minimum SiO₂ content for validity (wt%) */
  SiO2_min_wt: 99.0,
  /** Temperature range (°C) */
  temperatureRange: { min: 1100, max: 2300 },
  reference: 'Hetherington, G.; Jack, K.H.; Kennedy, J.C. (1964). "The Viscosity of Vitreous Silica." Physics and Chemistry of Glasses 5(5):130–136.',
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// 4. MILLS / NPL — Liquidus temperature regression
//
// Source: Mills, K.C. (2011). Estimating the Physical Properties of Slags. SAIMM.
// Formula: T_liq [°C] = 1225 + Σ(k_i · W_i)   (W_i = wt%)
// Valid: CaO-SiO₂ based slags, Al₂O₃ ≤ 20%, CaF₂ ≤ 15%
// ─────────────────────────────────────────────────────────────────────────────

export const MILLS_LIQUIDUS = {
  intercept: 1225,
  k: {
    SiO2:  1.85,
    Al2O3: 0.55,
    TiO2: -1.10,
    ZrO2:  2.40,
    CaO:  -1.15,
    MgO:  -2.20,
    FeO:  -1.40,
    MnO:  -1.25,
    Na2O: -7.50,
    K2O:  -6.80,
    Li2O: -12.40,
    CaF2: -4.85,
    B2O3: -3.50,
  } as Record<string, number>,
  reference: 'Mills, K.C. (2011). Estimating the Physical Properties of Slags. SAIMM.',
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// 5. IIDA MODEL — Industrial mixed slag viscosity (literature A(T)/E(T)+Bi*)
//
// Sources (RefKey.Iida2000 / Kekkonen2012 / Liu2019):
//   Iida et al. (2000) ISIJ Int. 40:S110 — A(T), E(T), Bi*
//   Kekkonen et al. (2012) Aalto ST 12/2012 — Table 9 η₀ᵢ/αᵢ (Modal Surya)
//   Liu et al. (2019) ISIJ Int. 59(3) — eqs 4–10; stainless α* variant only
//
// Formula: η [Pa·s] = A(T) · η₀ · exp(E(T) / Bi*)
//   A = 1.029 − 2.078e-3 T + 1.050e-6 T²
//   E = 28.46 − 2.884e-2 T + 4.000e-6 T²          (T in K)
//   η₀ = Σ Xᵢ · 1e-3 · Cᵢ · exp(Dᵢ/T)            (Table 9 C,D in mPa·s)
//   Bi* with α*_Al₂O₃ = a Bi + b W_Al₂O₃ + c     (CMAS eqs 36–38)
//   Fe₂O₃, Cr₂O₃ in Bi* numerator (basic)
//
// Valid: T = 1300–1800 °C, CaF₂ ≤ 8 mol%, above liquidus.
// OCR: tmp/reports/python/slag-viscosity-models/
// ─────────────────────────────────────────────────────────────────────────────

export const IIDA_MODEL = {
  /** A(T) = c0 + c1·T + c2·T² (T in K) */
  A_poly: { c0: 1.029, c1: -2.078e-3, c2: 1.050e-6 },
  /**
   * E(T) = c0 + c1·T + c2·T² (T in K).
   * Linear coeff is **−2.0884×10⁻²** (Iida / Forsbacka / Liu 2019).
   * Kekkonen 2012 and Mills 2011 print 2.884×10⁻² — typo; that makes E≪0 at steelmaking T.
   */
  E_poly: { c0: 28.46, c1: -2.0884e-2, c2: 4.000e-6 },
  /**
   * Table 9 Arrhenius η₀ᵢ [mPa·s] = C · exp(D/T_K); convert ×1e-3 → Pa·s.
   * Al₂O₃ contributes to η₀ but α* is computed separately for Bi*.
   */
  components: {
    SiO2:  { C_mPas: 0.13170, D_K: 5613.5 },
    ZrO2:  { C_mPas: 0.21281, D_K: 8943.8 },
    B2O3:  { C_mPas: 0.10772, D_K: 1654.6 },
    P2O5:  { C_mPas: 0.11907, D_K: 1995.1 },
    Al2O3: { C_mPas: 0.14792, D_K: 6679.5 },
    Fe2O3: { C_mPas: 0.17405, D_K: 5069.3 },
    TiO2:  { C_mPas: 0.17536, D_K: 5975.6 },
    BaO:   { C_mPas: 0.18891, D_K: 6255.6 },
    CaO:   { C_mPas: 0.13651, D_K: 8664.4 },
    MgO:   { C_mPas: 0.14743, D_K: 8393.1 },
    K2O:   { C_mPas: 0.12787, D_K: 2383.4 },
    Na2O:  { C_mPas: 0.13621, D_K: 3017.9 },
    Li2O:  { C_mPas: 0.11400, D_K: 5610.1 },
    MnO:   { C_mPas: 0.19612, D_K: 5789.0 },
    FeO:   { C_mPas: 0.21163, D_K: 4427.7 },
    Cr2O3: { C_mPas: 0.19708, D_K: 7466.6 },
    PbO:   { C_mPas: 0.26535, D_K: 2915.0 },
    CaF2:  { C_mPas: 0.14025, D_K: 4586.8 },
  } as Record<string, { C_mPas: number; D_K: number }>,
  /**
   * Fixed αᵢ for Bi (Al₂O₃ excluded — uses α*).
   * Fe₂O₃ / Cr₂O₃ are basic (numerator) in the modified Iida Bi*.
   */
  alpha: {
    SiO2:  { value: 1.48, type: 'acid'  as const },
    ZrO2:  { value: 0.08, type: 'acid'  as const },
    B2O3:  { value: 1.12, type: 'acid'  as const },
    P2O5:  { value: 1.23, type: 'acid'  as const },
    TiO2:  { value: 0.36, type: 'acid'  as const },
    CaO:   { value: 1.53, type: 'basic' as const },
    MgO:   { value: 1.51, type: 'basic' as const },
    K2O:   { value: 1.94, type: 'basic' as const },
    Na2O:  { value: 1.94, type: 'basic' as const },
    Li2O:  { value: 3.55, type: 'basic' as const },
    BaO:   { value: 0.87, type: 'basic' as const },
    FeO:   { value: 0.96, type: 'basic' as const },
    MnO:   { value: 1.03, type: 'basic' as const },
    PbO:   { value: 0.43, type: 'basic' as const },
    CaF2:  { value: 1.53, type: 'basic' as const },
    Fe2O3: { value: 0.08, type: 'basic' as const },
    Cr2O3: { value: 0.13, type: 'basic' as const },
  } as Record<string, { value: number; type: 'acid' | 'basic' }>,
  /** α*_Al₂O₃ = a Bi + b W_Al₂O₃ + c; a,b,c polynomials in T (K), CMAS */
  alphaAl2O3Poly: {
    a: { c0: 41.16,  c1: -4.3552e-2, c2: 1.20e-5 },
    b: { c0: 0.2062, c1: -3.4944e-4, c2: 1.40e-7 },
    c: { c0: -22.16, c1: 2.5568e-2,  c2: -8.00e-6 },
  },
  temperatureRange: { min_C: 1300, max_C: 1800 },
  CaF2_max_mol: 0.08,
  reference:
    'Iida et al. (2000) ISIJ Int. 40:S110; Kekkonen et al. (2012) Aalto ST 12/2012 Table 9; Liu et al. (2019) ISIJ Int. 59(3).',
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// 6. NAKAMOTO 2007 / 2009 — Structural α slag viscosity
//
// Implemented product: Nakamoto 2009 (extends 2007). API const name NAKAMOTO_2007
// kept for compatibility.
// Sources (RefKey.Nakamoto2009 / RefKey.Nakamoto2007):
//   Nakamoto, M. et al. (2009). ISIJ International 49(3):343–348.     (CaF₂ extension)
//   Nakamoto, M. et al. (2007). ISIJ International 47(10):1409–1415.  (base structural α)
//
// Formula: η [Pa·s] = A · exp(E_V / R T)
//   E_V = E / (1 + Σ α_i N_(NBO+FO)_i + Σ α_(j in Al) N_(Al-BO)_j)
//   A = 4.80×10⁻⁸ Pa·s,  E = 5.21×10⁵ J (pure SiO₂)
//   N fractions from Susa-style composition rules (see Ch. 13)
//
// CaF₂ path (2009) requires X(CaO) ≥ X(CaF₂). α_CaF₂ / α_CaO = 2.7.
// Valid: T ≈ 1100–2100 °C, above liquidus; CaF₂ ≥ 5 mol% preferred for routing.
// ─────────────────────────────────────────────────────────────────────────────

export const NAKAMOTO_2007 = {
  /** Pre-exponential constant (Pa·s) */
  A: 4.80e-8,
  /** Activation energy of pure SiO₂ (J) */
  E_SiO2_J: 5.21e5,
  /** αᵢ for NBO+FO terms (Table 2 / 2009 Table 1) */
  alpha: {
    CaO: 4.00,
    MgO: 3.43,
    FeO: 6.05,
    K2O: 6.25,
    Na2O: 7.35,
    Al2O3: 1.14,
    CaF2: 10.8,
  } as Record<string, number>,
  /** α_(j in Al) keyed by the oxide that supplies charge-compensating cation j */
  alphaInAl: {
    CaO: 1.46,
    MgO: 1.56,
    FeO: 3.15,
    K2O: -0.69,
    Na2O: 0.27,
  } as Record<string, number>,
  /** Basic oxides in the 2007 (no-CaF₂) multi-component sum */
  basicOxides: ['CaO', 'MgO', 'FeO', 'K2O', 'Na2O'] as const,
  /** Basics other than CaO when CaF₂ path splits CaO out */
  otherBasicOxides: ['MgO', 'FeO', 'K2O', 'Na2O'] as const,
  /** Molar masses for components in this model (g/mol) */
  molarMass: molarMassTableGramsPerMol([
    'SiO2', 'Al2O3', 'CaO', 'MgO', 'FeO', 'K2O', 'Na2O', 'CaF2',
  ]),
  /** Routing: offer Nakamoto when CaF₂-equivalent ≥ this mole fraction */
  CaF2_min_mol: 0.05,
  /**
   * Temperature envelope from 2007 Table 1 fit data (1373–2373 K across subsystems).
   * Narrower subsystem windows exist (e.g. SiO₂–FeO to ~1723 K).
   */
  temperatureRange: { min_C: 1100, max_C: 2100 },
  reference:
    'Nakamoto et al. (2007) ISIJ Int. 47(10):1409–1415; Nakamoto et al. (2009) ISIJ Int. 49(3):343–348.',
} as const;

