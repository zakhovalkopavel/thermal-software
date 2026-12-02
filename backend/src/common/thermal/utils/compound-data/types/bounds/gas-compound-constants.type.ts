/**
 * T-independent gas-phase scalars from compound-data / fluid registry.
 * Null when unpublished. `normalBoilingPoint_K` is literature ≈1 atm (not Tb(P)).
 */
export type GasCompoundConstants = {
  id: string;
  name: string;
  formula: string;
  molecularWeight_kg_mol: number | null;
  meltingPoint_K: number | null;
  normalBoilingPoint_K: number | null;
  /** Experimental thermal decomposition temperature [K] when published. */
  decompositionTemperature_K: number | null;
  /** Sourced estimated Td [K] when published (compare with experimental; soft advisory). */
  estimatedDecompositionTemperature_K: number | null;
  collisionDiameter_A: number | null;
  epsilonToKb_K: number | null;
  stockmayerDelta: number | null;
  criticalTemperature_K: number | null;
  criticalPressure_Pa: number | null;
  criticalVolume_m3_mol: number | null;
  acentricFactor: number | null;
  dipoleMoment_C_m: number | null;
  enthalpyFormation298_J_mol: number | null;
  gibbsEnergy298_J_mol: number | null;
};
