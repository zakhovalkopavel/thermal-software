/**
 * Nucleate pool-boiling defaults and printed coefficients.
 * Rohsenow `Incropera2011`; Cooper `Cooper1984`; Stephan `StephanAbdelsalam1980`;
 * Tolubinsky `Tolubinsky1980`; Gorenflo `VDI2010` H2.
 */
export const POOL_BOILING = {
  /** Incropera Table 10.1 water–copper, polished. */
  rohsenowCsf: 0.0128,
  /** Incropera Table 10.1 water exponent n. */
  rohsenowN: 1.0,
  /** Incropera Table 10.1 exponent n for liquids other than water. */
  rohsenowOtherN: 1.7,
  /** Cooper (8) general prefactor. */
  cooperPrefactor: 55,
  /** Cooper (8) horizontal copper cylinder prefactor. */
  cooperCopperCylinderPrefactor: 95,
  cooperFluxExponent: 0.67,
  cooperRpLogCoeff: 0.12,
  cooperRpLogSlope: 0.2,
  cooperLogPrExponent: -0.55,
  cooperMolarMassExponent: -0.5,
  /** Stephan p. 83 assumed Rp [µm] when roughness is unknown. */
  roughnessDefault_um: 1,
  stephanRpExponent: 0.133,
  stephanRpMin_um: 0.1,
  stephanRpMax_um: 10,
  /** Stephan water eq. (6) contact angle [deg]. */
  stephanWaterContactAngle_deg: 45,
  /** Stephan nomenclature: d = 0.146 β b. */
  stephanBreakOffPrefactor: 0.146,
  stephanWaterPrefactor: 0.246e7,
  stephanWaterX1: 0.673,
  stephanWaterX4: -1.58,
  stephanWaterX3: 1.26,
  stephanWaterX13: 5.22,
  stephanWaterPrMin: 1e-4,
  stephanWaterPrMax: 0.886,
  /** Stephan 1980 nomenclature: cp [kJ/(kg·K)] and r [kJ/kg]; stored props stay SI. */
  stephanSiToKilo: 1000,
  /** Tolubinsky water W'' [m/s] from the printed bubble row. */
  tolubinskyWaterGrowth_m_s: 0.155,
  tolubinskyNuPrefactor: 75,
  tolubinskyKExponent: 0.7,
  tolubinskyPrExponent: -0.2,
  tolubinskyPrandtlRatioExponent: 0.2,
  tolubinskyAlphaPrefactorExponent: 10 / 3,
  tolubinskyAlphaSuperheatExponent: 7 / 3,
  /** Convert catalogue Mr [kg/mol] to Cooper M [g/mol]. */
  molarMassGPerKg: 1000,
  /** Liquid properties evaluated this far below T_sat when the boiling point itself is unavailable. */
  saturationPropertyOffset_K: 0.05,
} as const;
