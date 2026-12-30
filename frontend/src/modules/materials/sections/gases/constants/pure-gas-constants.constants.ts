import type { GasCompoundConstants } from '../../../types/gas-compound-constants.type';

/** T-independent compound scalars shown in the pure-gas constants table. */
export const PURE_GAS_CONSTANTS = [
  { key: 'molecularWeight_kg_mol', label: 'M', unit: 'kg/mol' },
  { key: 'meltingPoint_K', label: 'Tm', unit: 'K' },
  { key: 'normalBoilingPoint_K', label: 'Tb', unit: 'K' },
  { key: 'decompositionTemperature_K', label: 'Td', unit: 'K' },
  { key: 'estimatedDecompositionTemperature_K', label: 'Td (est.)', unit: 'K' },
  { key: 'collisionDiameter_A', label: 'σ', unit: 'Å' },
  { key: 'epsilonToKb_K', label: 'ε/kB', unit: 'K' },
  { key: 'stockmayerDelta', label: 'δ', unit: '–' },
  { key: 'criticalTemperature_K', label: 'Tc', unit: 'K' },
  { key: 'criticalPressure_Pa', label: 'Pc', unit: 'Pa' },
  { key: 'criticalVolume_m3_mol', label: 'Vc', unit: 'm³/mol' },
  { key: 'acentricFactor', label: 'ω', unit: '–' },
  { key: 'dipoleMoment_C_m', label: 'μd', unit: 'C·m' },
  { key: 'enthalpyFormation298_J_mol', label: 'ΔHf°298 (gas)', unit: 'J/mol' },
  { key: 'gibbsEnergy298_J_mol', label: 'ΔGf°298 (gas)', unit: 'J/mol' },
] as const satisfies ReadonlyArray<{
  key: keyof GasCompoundConstants;
  label: string;
  unit: string;
}>;
