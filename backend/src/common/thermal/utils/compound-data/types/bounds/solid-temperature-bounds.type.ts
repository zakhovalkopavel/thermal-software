/**
 * Solid-phase temperature window for a compound.
 * Capable when solid Cp equations or condensed NASA keys exist.
 */
export type SolidTemperatureBounds = {
  id: string;
  cas: string | null;
  name: string;
  formula: string;
  displayFormula: string;
  /** True when solid Cp (equation or condensed NASA) is available. */
  capable: boolean;
  /** Lower bound: min of solid Cp equation floors (null when unknown). */
  Tmin_K: number | null;
  /** Upper bound: melting point, else solid Cp equation ceiling. */
  Tmax_K: number | null;
  meltingPoint_K: number | null;
  /** Experimental thermal decomposition temperature [K] when published (also applied to Tmax). */
  decompositionTemperature_K: number | null;
  /** Sourced estimated Td [K]; soft advisory only (never caps Tmax). */
  estimatedDecompositionTemperature_K: number | null;
  message?: string;
};
