import { describe, expect, it } from 'vitest';
import type { GasCompoundConstants } from '../../../types/gas-compound-constants.type';
import { toPureGasConstantRows } from './pure-gas-constant-rows.mapper';

const N2: GasCompoundConstants = {
  id: 'nitrogen',
  name: 'nitrogen',
  formula: 'N2',
  molecularWeight_kg_mol: 0.028014,
  meltingPoint_K: 63.15,
  normalBoilingPoint_K: 77.35,
  decompositionTemperature_K: null,
  estimatedDecompositionTemperature_K: null,
  collisionDiameter_A: 3.667,
  epsilonToKb_K: 99.8,
  stockmayerDelta: null,
  criticalTemperature_K: 126.2,
  criticalPressure_Pa: 3.39e6,
  criticalVolume_m3_mol: 8.95e-5,
  acentricFactor: 0.037,
  dipoleMoment_C_m: null,
  enthalpyFormation298_J_mol: 0,
  gibbsEnergy298_J_mol: 0,
};

describe('gases › pure-gas-constant-rows', () => {
  it('maps constants into property rows keyed by gas id', () => {
    const rows = toPureGasConstantRows({ N2 }, ['N2']);
    expect(rows[0]).toEqual({ label: 'M', unit: 'kg/mol', N2: 0.028014 });
    expect(rows.find((row) => row.label === 'Tm')).toMatchObject({ N2: 63.15 });
    expect(rows.find((row) => row.label === 'σ')).toMatchObject({ N2: 3.667 });
    expect(rows.find((row) => row.label === 'δ')).toBeUndefined();
    expect(rows.find((row) => row.label === 'Td')).toBeUndefined();
  });

  it('shows Td when decomposition temperature is published', () => {
    const withTd: GasCompoundConstants = { ...N2, decompositionTemperature_K: 1200 };
    const rows = toPureGasConstantRows({ N2: withTd }, ['N2']);
    expect(rows.find((row) => row.label === 'Td')).toMatchObject({ N2: 1200, unit: 'K' });
  });

  it('shows Td (est.) when estimated decomposition temperature is published', () => {
    const withEst: GasCompoundConstants = {
      ...N2,
      estimatedDecompositionTemperature_K: 900,
    };
    const rows = toPureGasConstantRows({ N2: withEst }, ['N2']);
    expect(rows.find((row) => row.label === 'Td (est.)')).toMatchObject({ N2: 900, unit: 'K' });
  });

  it('leaves missing gases blank', () => {
    const rows = toPureGasConstantRows({ N2 }, ['N2', 'O2']);
    expect(rows[0]).toMatchObject({ N2: 0.028014, O2: undefined });
  });
});
