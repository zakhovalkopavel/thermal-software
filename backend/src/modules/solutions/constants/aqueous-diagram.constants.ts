import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { SOLUTION_PROPERTY } from '../../heat-treatment/constants/solution-property.constants';

/**
 * Numerical limits for confirmed aqueous-phase-diagram evaluation,
 * homogeneous-window checks, property sweeps, and solution expansivity.
 */
export const AQUEOUS_DIAGRAM = {
  /** Atmospheric pressure of the handbook plates [Pa]. */
  ATMOSPHERIC_PRESSURE_PA: STANDARD_CONDITIONS.PRESSURE_PA,
  /** Diagram boiling is used when |P − 1 atm| is within this tolerance [Pa]. */
  ATMOSPHERIC_TOLERANCE_PA: 500,
  /** Sweep point count inclusive bounds. */
  SWEEP_POINT_MIN: 2,
  SWEEP_POINT_MAX: 100,
  /** Central-difference step for β [K]. */
  BETA_DELTA_T_K: 0.5,
  /** Fallback central-difference step when a neighbour density is refused [K]. */
  BETA_DELTA_T_FALLBACK_K: 0.1,
  /** Brent tolerance on temperature [°C], mass fraction, and span parameter. */
  ROOT_TOL: SOLUTION_PROPERTY.ROOT_TOL,
  /** Samples used to locate a sign change before brentq. */
  SIGN_SAMPLES: SOLUTION_PROPERTY.SIGN_SAMPLES,
  /** Open upper end of a mass fraction. */
  MASS_FRACTION_OPEN_MAX: SOLUTION_PROPERTY.MASS_FRACTION_OPEN_MAX,
  /** Lower mass-fraction bracket for the boiling-saturation root. */
  BOILING_SATURATION_XI_MIN: 1e-4,
  /** Mass percent to mass fraction. */
  WT_PERCENT_PER_FRACTION: 100,
  /** Celsius to kelvin offset [K]. */
  ZERO_CELSIUS_K: STANDARD_CONDITIONS.ZERO_CELSIUS_K,
  /** Ice-limb axis composition tolerance [wt%]. */
  ICE_AXIS_WT_TOL: 0.25,
  /** Ice-limb axis temperature tolerance [°C]. */
  ICE_AXIS_T_TOL_C: 0.5,
  /** Branch-join composition tolerance [wt%]. */
  JOIN_WT_TOL: 0.6,
  /** Branch-join temperature tolerance [°C]. */
  JOIN_T_TOL_C: 2,
  /** Parametric span parameter bounds. */
  SPAN_S_MIN: 0,
  SPAN_S_MAX: 1,
  /** Window comparison slack on temperature [K]. */
  WINDOW_T_SLACK_K: 1e-6,
  /** Window comparison slack on mass fraction. */
  WINDOW_W_SLACK: 1e-9,
  /** Lower temperature [K] scanned when locating the liquid Tmin of a composition. */
  LIQUID_SPAN_T_MIN_K: 180,
  /** Binary-search steps for the liquid temperature span. */
  LIQUID_SPAN_SEARCH_STEPS: 40,
} as const;
