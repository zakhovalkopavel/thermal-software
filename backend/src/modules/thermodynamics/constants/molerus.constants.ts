/**
 * Molerus wall-to-bed Nusselt coefficients.
 * RohsenowHartnettCho1998 Table 13.3 eq. 13.3.3.
 * K is the gas conductivity. c is the particle heat capacity.
 */
export const MOLERUS = {
  particleCoeff: 0.125,
  gasCoeff: 0.165,
  aPrefactor: 33.3,
  bPrefactor: 0.28,
  eSlipCoeff: 0.05,
  conductivityHalf: 0.5,
  arMax: 1e8,
} as const;
