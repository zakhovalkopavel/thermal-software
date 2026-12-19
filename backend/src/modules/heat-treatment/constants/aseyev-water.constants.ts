/**
 * Pure-water auxiliaries from Aseyev Methods eqs (1.2), (5.2), (6.3), (4.2).
 * Viscosity workbook values are μPa·s; multiply by VISCOSITY_TO_SI for Pa·s.
 */
export const ASEYEV_WATER = {
  densityLow: {
    maxC: 150,
    intercept: 999.810745,
    R: [
      15.910174, -73.840671, 141.693443, -297.162815,
      160.758796, 146.727674, -194.580793, 58.847919,
    ],
    exponents: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5],
  },
  conductivityLow: {
    maxC: 135,
    L0: 560.971778,
    L1: 178.153112,
    L2: 59.731618,
    L3: -245.008302,
    L4: 124.973313,
  },
  viscosity: {
    S0: 4496.839782,
    S1: -4.644252,
    S2: -7025.494506,
    S3: -159.419139,
    S4: 4104.442382,
    S5: 316.705387,
    S6: -1486.934219,
  },
  heatCapacityLow: {
    maxC: 40,
    a0: 4.21703,
    a1: -0.068372,
    a2: -0.193808,
    a3: 0.340252,
  },
  /** μPa·s → Pa·s (printed Pa·s values are μPa·s). */
  VISCOSITY_TO_SI: 1e-6,
  /** Workbook Cp of water is kJ/(kg·K); solution Cp eq (4.1) is J/(kg·K). */
  HEAT_CAPACITY_KJ_TO_J: 1e3,
  MASS_PERCENT_SCALE: 100,
} as const;
