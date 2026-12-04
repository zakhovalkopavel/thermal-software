import { BoilingPointSource } from '../../types/bounds/boiling-point-source.type';

/**
 * Gas-state temperature window for a compound at pressure P.
 * `Tmin_K` is the boiling temperature at P when known.
 * Capable only when gas μ, λ and Cp (or NASA) exist.
 */
export type GasTemperatureBounds = {
  id: string;
  cas: string | null;
  name: string;
  formula: string;
  displayFormula: string;
  P_Pa: number;
  /** True when any gas Cp/NASA/μ/λ is available (partial OK). */
  capable: boolean;
  /** Lower bound for gas-phase calculations: boiling temperature at P when known. */
  Tmin_K: number | null;
  /** Upper bound: widest gas correlation ceiling. */
  Tmax_K: number | null;
  boilingPoint_K: number | null;
  boilingPointSource: BoilingPointSource | null;
  normalBoilingPoint_K: number | null;
  /** Experimental thermal decomposition temperature [K] when published (also applied to Tmax). */
  decompositionTemperature_K: number | null;
  /** Sourced estimated Td [K]; soft advisory only (never caps Tmax). */
  estimatedDecompositionTemperature_K: number | null;
  message?: string;
}
