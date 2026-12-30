/** T-independent scalars of one phase, or of the compound itself; absent = not published. SI units. */
export type PhaseConstants = {
  molecularWeight_kg_mol?: number;
  meltingPoint_K?: number;
  normalBoilingPoint_K?: number;
  decompositionTemperature_K?: number;
  estimatedDecompositionTemperature_K?: number;
  criticalTemperature_K?: number;
  criticalPressure_Pa?: number;
  criticalVolume_m3_mol?: number;
  acentricFactor?: number;
  dipoleMoment_C_m?: number;
  enthalpyFusion_J_mol?: number;
  flashPoint_K?: number;
  autoignitionTemperature_K?: number;
  logKow?: number;
  vdwArea_m2_mol?: number;
  vdwVolume_m3_mol?: number;
  collisionDiameter_A?: number;
  epsilonToKb_K?: number;
  stockmayerDelta?: number;
  lowerExplosionLimit?: number;
  upperExplosionLimit?: number;
  /** Density at about 298 K [kg/m³] */
  density298_kg_m3?: number;
  molarVolume_m3_mol?: number;
  viscosity298_Pa_s?: number;
  thermalConductivity298_WmK?: number;
  solubilityParameter_Pa05?: number;
  /** Mass fraction in water [-] */
  waterSolubility?: number;
  heatCapacity298_J_molK?: number;
  enthalpyFormation298_J_mol?: number;
  entropy298_J_molK?: number;
  gibbsEnergy298_J_mol?: number;
  enthalpyCombustion_J_mol?: number;
};
