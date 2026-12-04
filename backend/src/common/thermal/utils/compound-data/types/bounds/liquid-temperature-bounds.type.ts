import { BoilingPointSource } from '../../types/bounds/boiling-point-source.type';

/**
 * Liquid-state temperature window for a compound at pressure P.
 * Capable when any liquid Cp / μ / λ / ρ equation exists (partial OK).
 */
export type LiquidTemperatureBounds = {
  id: string;
  cas: string | null;
  name: string;
  formula: string;
  displayFormula: string;
  P_Pa: number;
  /** True when any liquid Cp / μ / λ / ρ is available. */
  capable: boolean;
  /** Lower bound: melting point Tm (phase window). */
  Tmin_K: number | null;
  /** Upper bound: boiling temperature at the requested P (phase window). */
  Tmax_K: number | null;
  meltingPoint_K: number | null;
  boilingPoint_K: number | null;
  boilingPointSource: BoilingPointSource | null;
  normalBoilingPoint_K: number | null;
  /** Experimental thermal decomposition temperature [K] when published (also applied to Tmax). */
  decompositionTemperature_K: number | null;
  /** Sourced estimated Td [K]; soft advisory only (never caps Tmax). */
  estimatedDecompositionTemperature_K: number | null;
  message?: string;
}
