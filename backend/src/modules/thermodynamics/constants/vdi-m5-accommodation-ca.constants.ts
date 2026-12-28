/** Accommodation constants \(C_A\) from VDI M5 eqs. (22)–(23) tables. */
export const VDI_M5_ACCOMMODATION_CA = {
  He: 50,
  Ne: 6,
  Ar: 3,
  Kr: 2.5,
  Xe: 2.25,
  H2: Number.POSITIVE_INFINITY,
  H2O: 3.62,
  water: 3.62,
  steam: 3.62,
  air: 2.8,
  CO2: 2.8,
} as const;
