/**
 * VDI 2010 H2 Table 2 copper reference wall, printed p. 769.
 * Effusivity b_Cu = 35.35 kW s^{0.5} / m² K. Thermal inertia (λρc)_Cu = b².
 */
export const GORENFLO_COPPER_REFERENCE = {
  copperEffusivity_kW_s05_m2K: 35.35,
  kiloToSi: 1000,
} as const;
