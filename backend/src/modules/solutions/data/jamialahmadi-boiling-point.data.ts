import { RefKey } from '../../../common/thermal/enum/ref-key.enum';

/**
 * Table 2 boiling-point coefficients and Table 1 concentration windows.
 * Tb = a0 + a1 C^a2 with C in kg/m³. Eq. (41) uses a1 and a2 only.
 * The page prints NaCl a0 = 273.29; Fig. 4 on the same page starts near 373 K.
 * Refs: JamialahmadiHelalizadehMullerSteinhagen2004, pp. 732–733.
 */
export const JAMIALAHMADI_BOILING_POINT = [
  {
    solute: 'NaCl',
    a0_K: 273.29,
    a1_K_m3_kg: 0.00589,
    a2: 1.223,
    cMin_kg_m3: 1,
    cMax_kg_m3: 80,
    ref: RefKey.JamialahmadiHelalizadehMullerSteinhagen2004,
    page: 733,
  },
  {
    solute: 'Na2SO4',
    a0_K: 373.17,
    a1_K_m3_kg: 0.01293,
    a2: 0.906,
    cMin_kg_m3: 1,
    cMax_kg_m3: 150,
    ref: RefKey.JamialahmadiHelalizadehMullerSteinhagen2004,
    page: 733,
  },
  {
    solute: 'KNO3',
    a0_K: 373.17,
    a1_K_m3_kg: 0.0154,
    a2: 0.886,
    cMin_kg_m3: 1,
    cMax_kg_m3: 100,
    ref: RefKey.JamialahmadiHelalizadehMullerSteinhagen2004,
    page: 733,
  },
] as const;
