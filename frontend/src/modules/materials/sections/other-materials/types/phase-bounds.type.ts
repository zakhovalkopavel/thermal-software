import type { BoilingPointSource } from '../../../types/boiling-point-source.type';

/** Temperature window of a state: the fields common to the gas, liquid and solid bounds. */
export type PhaseBounds = {
  capable: boolean;
  Tmin_K: number | null;
  Tmax_K: number | null;
  P_Pa?: number;
  meltingPoint_K?: number | null;
  boilingPoint_K?: number | null;
  boilingPointSource?: BoilingPointSource | null;
  decompositionTemperature_K: number | null;
  estimatedDecompositionTemperature_K: number | null;
};
