/**
 * Jamialahmadi, Helalizadeh, Müller-Steinhagen 2004 electrolyte pool-boiling
 * coefficients. Heat-flux factors that sit in the sigmoid use kW/m², as printed.
 */
export const JAMIALAHMADI_ELECTROLYTE = {
  /** Liquid-side mass-transfer coefficient β [m/s], p. 738. */
  MASS_TRANSFER_M_S: 2e-4,
  /** Heat-transfer to mass-transfer area ratio B0, p. 738. */
  B0: 1,
  /** rw for ns = 0, eq. (26). */
  RW: 1,
  /** Heater-specific Gorenflo reference α0 [kW/m²K], p. 740. */
  ALPHA0_KW_M2K: 5,
  /** Reference heat flux q0 [kW/m²], p. 734. */
  Q0_KW_M2: 20,
  /** Sigmoid gain b0, p. 740. */
  SIGMOID_GAIN: 0.42,
  /** Sigmoid steepness b1, p. 740. */
  SIGMOID_STEEPNESS: 0.15,
  /** Bubble-breakup heat flux [kW/m²], p. 740. */
  BREAKUP_KW_M2: 220,
  /** Printed 0.15 · 220 in eq. (41). */
  SIGMOID_EXP_OFFSET: 33,
  /** Printed 1 + 0.42 in eq. (41). */
  SIGMOID_DENOM_OFFSET: 1.42,
  W_PER_KW: 1000,
  /** Table 1 heat-flux window [kW/m²]. */
  Q_MIN_KW_M2: 10,
  Q_MAX_KW_M2: 350,
  ROOT_TOL: 1e-8,
  /** Samples used to locate a sign change of α(q) ΔT − q before brentq. */
  Q_SAMPLES: 48,
  FQ_N_INTERCEPT: 0.9,
  FQ_N_PR_COEFF: 0.3,
  FQ_N_PR_EXP: 0.3,
  FP_PR_COEFF: 1.2,
  FP_PR_EXP: 0.27,
  FP_LINEAR: 2.5,
  FWM_EXP: 0.25,
  WATER_COMPOUND_ID: 'water',
  CELSIUS_OFFSET_K: 273.15,
  /** Named correlation on the solution HTC nucleate result. */
  CORRELATION: 'jamialahmadi_2004',
  TOLUBINSKY_CORRELATION: 'tolubinsky_kobasko',
} as const;
