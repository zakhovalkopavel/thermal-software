/**
 * VDI 2010 H2 Gorenflo pool-boiling coefficients, printed pp. 761–770.
 */
export const GORENFLO_POOL = {
  q0_W_m2: 20_000,
  pStar0: 0.1,
  ra0_um: 0.4,
  waterN0: 0.9,
  waterNSlope: 0.3,
  waterNPExponent: 0.15,
  waterFpA: 1.73,
  waterFpAExponent: 0.27,
  waterFpB: 6.1,
  waterFpC: 0.68,
  otherN0: 0.95,
  otherNSlope: 0.3,
  otherNPExponent: 0.3,
  otherFpA: 0.7,
  otherFpAExponent: 0.2,
  otherFpB: 4,
  otherFpC: 1.4,
  wallRoughnessExponent: 2 / 15,
  wallMaterialExponent: 0.25,
  alpha0CalcPrefactor: 3.58,
  alpha0CalcExponent: 0.6,
  alpha0_kW_to_W: 1000,
} as const;
