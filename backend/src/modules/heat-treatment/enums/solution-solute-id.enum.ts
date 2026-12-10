/**
 * Registered aqueous solutes: metal/cation-first member → conventional formula value.
 * Polyatomic salts without parentheses use expanded counts (e.g. `MgN2O4 = 'Mg(NO2)2'`).
 */
export enum SolutionSoluteId {
  NaCl = 'NaCl',
  KCl = 'KCl',
  CaCl2 = 'CaCl2',
  MgCl2 = 'MgCl2',
  NaNO3 = 'NaNO3',
  KNO3 = 'KNO3',
  CaN2O6 = 'Ca(NO3)2',
  MgN2O6 = 'Mg(NO3)2',
  NaNO2 = 'NaNO2',
  KNO2 = 'KNO2',
  CaN2O4 = 'Ca(NO2)2',
  MgN2O4 = 'Mg(NO2)2',
  Na2CO3 = 'Na2CO3',
  K2CO3 = 'K2CO3',
  NaOH = 'NaOH',
}
