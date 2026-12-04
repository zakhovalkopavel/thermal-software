/** Shared shape for metal / solid / refractory range-average responses. */
export type MaterialRangeAverage = {
  lambda_WmK: number;
  T_lo_K: number;
  T_hi_K: number;
  specificHeat_JkgK?: number;
  density_kgm3?: number;
  thermalDiffusivity_m2s?: number;
  notes?: string[];
};
