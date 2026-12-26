/**
 * VDI 2010 H2 Table 1 water row at p0* = 0.1, q0 = 20 kW/m², Ra0 = 0.4 µm.
 * α0,exp 2009 update is the preferred experimental reference.
 */
export const GORENFLO_WATER_REFERENCE = {
  alpha0Exp_kW_m2K: 5.6,
  alpha0Calc2009_kW_m2K: 4.13,
  criticalPressure_bar: 220.64,
  sigma_mN_m: 33.67,
  dpdt_kPa_K: 42.694,
} as const;
