/**
 * Pool-boiling CHF and minimum-flux coefficients.
 * RohsenowHartnettCho1998 (15.122)–(15.138), (15.146).
 * ElkassabgiLienhard1988: subcooling limit of organic liquids (Figs. 3–6).
 * Lienhard1988: subcooling and wire diameters of the water data (p. 1279).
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
  /** Largest subcooled / saturated CHF ratio. Not applied to pure water, whose data pass it. */
  subcoolFluxCap: 2.5,
  /** Largest subcooling of the Ivey–Morris water data [K]. */
  waterSubcoolDataMax_K: 72,
  /** Wire diameters of the Ivey–Morris water data [m]. */
  subcoolWireDiameterMin_m: 0.00122,
  subcoolWireDiameterMax_m: 0.00267,
  viscosityNumberMin: 400,
  plateSizeFactor: 32.6,
} as const;
