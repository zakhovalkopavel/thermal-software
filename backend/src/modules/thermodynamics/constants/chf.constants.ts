/**
 * Pool-boiling CHF and minimum-flux coefficients.
 * RohsenowHartnettCho1998 (15.122)–(15.138), (15.146).
 */
export const CHF = {
  lienhardPlateK: 0.149,
  lienhardCylinderLargeK: 0.118,
  lienhardCylinderSmallCoeff: 0.123,
  cylinderLargeR: 1.17,
  cylinderMinR: 0.12,
  zuberPiOver24: Math.PI / 24,
  berensonMinFluxC: 0.09,
  iveyMorrisCoeff: 0.102,
  iveyDensityExponent: 0.25,
  subcoolFluxCap: 2.5,
  viscosityNumberMin: 400,
  plateSizeFactor: 32.6,
} as const;
