/**
 * In-tube condensation coefficients.
 * Shah RohsenowHartnettCho1998 (14.139)–(14.140) and Table 17.25;
 * Jaster–Kosky (14.123)–(14.125); Breber (14.118).
 */
export const IN_TUBE_CONDENSATION = {
  shahCoeff: 3.8,
  shahQualityA: 0.76,
  shahQualityB: 0.04,
  shahPressureExponent: 0.38,
  shahLiquidExponent: 0.8,
  liquidNuCoeff: 0.023,
  liquidNuReExponent: 0.8,
  liquidNuPrExponent: 0.4,
  jasterCoeff: 0.728,
  jasterVoidExponent: 0.75,
  stratifiedDensityExponent: 2 / 3,
  annularJgMin: 1.5,
  stratifiedJgMax: 0.5,
  shahReMin: 100,
  shahReMax: 63000,
  shahPrMin: 1,
  shahPrMax: 13,
} as const;
