export type CompoundSolidBounds = {
  id: string;
  cas: string | null;
  name: string;
  formula: string;
  displayFormula: string;
  capable: boolean;
  Tmin_K: number | null;
  Tmax_K: number | null;
  meltingPoint_K: number | null;
  decompositionTemperature_K: number | null;
  estimatedDecompositionTemperature_K: number | null;
  message?: string;
};
