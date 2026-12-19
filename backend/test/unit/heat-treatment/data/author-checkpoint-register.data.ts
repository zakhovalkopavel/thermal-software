/**
 * Printed author results and the group register for the conductivity models.
 * A calculated column is not copied into the measurement dataset.
 * See docs/AUTHOR_CHECKPOINT_TESTS.md.
 */

export const PRINTED_LAMBDA_TIMES_1E3_HALF_UNIT = 0.5;

/** Salts whose A enters a closed printed formula-(2) result. The cells are magomedov1998/checkpoints.json. */
export const MAGOMEDOV_CHECKED_SALTS = ['MgCl2', 'MgSO4'] as const;

/**
 * A calculated column exists, and the water conductivity, the density, or the
 * saturation pressure it needs is not printed.
 */
export const MAGOMEDOV_INPUT_NOT_PRINTED_SALTS = [
  'NaF', 'NaCl', 'CaCl2', 'KCl', 'LiBr', 'Na2SO4',
] as const;

/** Table 1 only. No calculated column uses this salt. */
export const MAGOMEDOV_NO_PRINTED_RESULT_SALTS = [
  'LiCl', 'BaCl2', 'CdCl2', 'ZnCl2', 'KBr', 'NaBr', 'BaBr2', 'CaBr2', 'MgBr2',
  'KI', 'NaI', 'BaI2', 'KNO3', 'NaNO3', 'Ba(NO3)2', 'Ca(NO3)2', 'Cu(NO3)2',
  'Sr(NO3)2', 'ZnSO4', 'K2CO3', 'Na2CO3',
] as const;

export const MAGOMEDOV_CHECKED_EQUATIONS = ['2'] as const;

export const MAGOMEDOV_INPUT_NOT_PRINTED_EQUATIONS = ['1', '3', '4'] as const;

/** No thermal conductivity is printed at a stated composition. */
export const WANG_NO_PRINTED_RESULT = [
  'equation:1', 'equation:3', 'equation:5', 'equation:6', 'equation:7',
  'ion:Na+', 'ion:Mg2+', 'ion:Ca2+', 'ion:K+', 'ion:Cl-', 'ion:SO42-',
  'ion:HCO3-', 'ion:Br-', 'ion:CO32-',
  'pair:Ca2+|Na+', 'pair:Cl-|SO42-', 'pair:K+|Ca2+', 'pair:K+|Cl-', 'pair:K+|Na+',
  'pair:K+|SO42-', 'pair:Mg2+|Ca2+', 'pair:Mg2+|Cl-', 'pair:Mg2+|Na+',
  'pair:Mg2+|SO42-', 'pair:Na+|Br-', 'pair:Na+|Cl-', 'pair:Na+|CO32-',
  'pair:Na+|HCO3-',
  'state:Na+', 'state:K+', 'state:Mg2+', 'state:Ca2+', 'state:Cl-', 'state:SO42-',
  'state:Br-', 'state:MgCl2(aq)', 'state:CaCl2(aq)', 'state:MgSO4(aq)',
  'state:CaSO4(aq)', 'state:MgCO3(aq)', 'state:CaCO3(aq)',
  'interaction:Na+|Cl-', 'interaction:Na+|SO42-', 'interaction:Na+|HCO3-',
  'interaction:Na+|CO32-', 'interaction:K+|Cl-', 'interaction:K+|SO42-',
  'interaction:K+|HCO3-', 'interaction:K+|CO32-', 'interaction:Mg2+|Cl-',
  'interaction:Mg2+|SO42-', 'interaction:Mg2+|HCO3-', 'interaction:Ca2+|Cl-',
  'interaction:Ca2+|SO42-', 'interaction:Ca2+|HCO3-', 'interaction:Ca2+|CO32-',
  'interaction:Na+|K+', 'interaction:Na+|Mg2+', 'interaction:Na+|Ca2+',
  'interaction:K+|Mg2+', 'interaction:K+|Ca2+', 'interaction:Cl-|SO42-',
  'interaction:Cl-|HCO3-', 'interaction:Cl-|CO32-', 'interaction:SO42-|CO32-',
  'interaction:CaCl2(aq)|Na+', 'interaction:CaCl2(aq)|K+', 'interaction:CaCl2(aq)|H2O',
  'interaction:MgCl2(aq)|Na+', 'interaction:MgCl2(aq)|K+', 'interaction:MgSO4(aq)|Cl-',
  'interaction:CaSO4(aq)|Na+', 'interaction:CaSO4(aq)|K+', 'interaction:CaSO4(aq)|Mg2+',
  'interaction:CaSO4(aq)|Cl-', 'interaction:CaCO3(aq)|Na+', 'interaction:CaCO3(aq)|K+',
] as const;

/**
 * Table 2 and Tables 4–9 print calculated values. Formula (1) needs a density
 * Table 2 does not print. Formulas (4)–(9) need water properties that are not printed.
 */
export const MOHAMAD_INPUT_NOT_PRINTED = [
  'equation:1', 'equation:4', 'equation:5', 'equation:6', 'equation:7',
  'equation:8', 'equation:9',
  'ion:OH-', 'ion:F-', 'ion:Cl-', 'ion:Br-', 'ion:I-', 'ion:NO2-', 'ion:NO3-',
  'ion:ClO3-', 'ion:ClO4-', 'ion:BrO3-', 'ion:CO32-', 'ion:SiO32-', 'ion:SO32-',
  'ion:SO42-', 'ion:S2O32-', 'ion:CrO42-', 'ion:Cr2O72-', 'ion:H+', 'ion:Li+',
  'ion:Na+', 'ion:K+', 'ion:NH4+', 'ion:Mg2+', 'ion:Ca2+', 'ion:Sr2+', 'ion:Ba2+',
  'ion:Ag+', 'ion:Cu2+', 'ion:Zn2+', 'ion:Pb2+', 'ion:Co2+', 'ion:Al3+', 'ion:Th4+',
  'system:AgF', 'system:KI', 'system:KF', 'system:LiI', 'system:KCl', 'system:NaI',
  'system:LiCl', 'system:NH4I', 'system:NaCl', 'system:RbI', 'system:RbCl',
  'system:BaI2', 'system:BaCl2', 'system:CaI2', 'system:CaCl2', 'system:CoI2',
  'system:CdCl2', 'system:MgI2', 'system:CoCl2', 'system:NiI2', 'system:CuCl2',
  'system:SrI2', 'system:FeCl2', 'system:ZnI2', 'system:FeCl3', 'system:HNO3',
  'system:MgCl2', 'system:AgNO3', 'system:MnCl2', 'system:KNO3', 'system:NiCl2',
  'system:LiNO3', 'system:SrCl2', 'system:NaNO3', 'system:ZnCl2', 'system:RbNO3',
  'system:NaClO3', 'system:Ca(NO3)2', 'system:NaClO4', 'system:Cd(NO3)2',
  'system:K2CrO4', 'system:Co(NO3)2', 'system:Na2CrO4', 'system:Cu(NO3)2',
  'system:Na2S2O3', 'system:Mg(NO3)2', 'system:KBr', 'system:Ni(NO3)2',
  'system:LiBr', 'system:Pb(NO3)2', 'system:NaBr', 'system:Sr(NO3)2',
  'system:NH4Br', 'system:Zn(NO3)2', 'system:RbBr', 'system:CoSO4', 'system:BaBr2',
  'system:CuSO4', 'system:CaBr2', 'system:MgSO4', 'system:CdBr2', 'system:NiSO4',
  'system:CoBr2', 'system:ZnSO4', 'system:FeBr2', 'system:Li2SO4', 'system:MgBr2',
  'system:(NH4)2SO4', 'system:NiBr2', 'system:NaBrO3', 'system:SrBr2',
  'system:H2SO4', 'system:ZnBr2', 'system:H2CrO4',
] as const;

/** Table 1 only. Printed calculated σ always needs an unprinted activity. */
export const LILU_NO_PRINTED_RESULT_SALTS = [
  'AgNO3', 'BaCl2', 'CaCl2', 'CsCl', 'CuSO4', 'HCl', 'HClO4', 'HNO3', 'H2SO4',
  'KBr', 'KCl', 'KC2H3O2', 'K2CrO4', 'K3Fe(CN)6', 'KI', 'KNO2', 'KNO3', 'KOH',
  'K2SO4', 'LaCl3', 'LiBr', 'LiCl', 'MgCl2', 'MgSO4', 'MnCl2', 'NaBr', 'NaCl',
  'NaCHO2', 'NaC2H3O2', 'NaC3H5O2', 'NaC4H7O2', 'Na2CrO4', 'NaI', 'NaNO3',
  'NaOH', 'Na2SO4', 'NH4Cl', 'NH4NO3', '(NH4)2SO4', 'RbCl', 'SrCl2', 'Sr(NO3)2',
  'UO2SO4', 'Zn(NO3)2', 'ZnSO4',
] as const;

/**
 * Table 5 prints Model 1/2 σ for HNO₃–KNO₃, but a_MX is not printed.
 * Temperature AAPD tables likewise need Pitzer activities.
 */
export const LILU_INPUT_NOT_PRINTED_EQUATIONS = ['14', '25', '29'] as const;
