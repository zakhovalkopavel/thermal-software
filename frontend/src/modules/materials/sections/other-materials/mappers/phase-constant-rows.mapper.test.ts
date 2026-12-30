import { describe, expect, it } from 'vitest';
import { toQuantityUnits } from '@/shared/units';
import { toPhaseConstantRows } from './phase-constant-rows.mapper';

describe('toPhaseConstantRows', () => {
  it('lists the compound first, then each state, in the chosen units', () => {
    const rows = toPhaseConstantRows(
      {
        id: 'x',
        common: { criticalPressure_Pa: 5310000 },
        gas: { enthalpyFormation298_J_mol: 87500 },
        liquid: { enthalpyFormation298_J_mol: 31600 },
        solid: {},
      },
      toQuantityUnits({ temperatureUnit: 'C', pressureUnit: 'bar' }),
    );
    expect(rows).toEqual([
      { id: 'common:criticalPressure_Pa', symbol: 'P', subscript: 'c', superscript: undefined, name: 'critical pressure', value: 53.1, unit: 'bar' },
      { id: 'gas:enthalpyFormation298_J_mol', symbol: 'ΔH', subscript: 'f', superscript: '°298', name: 'enthalpy of formation, gas', value: 87500, unit: 'J/mol' },
      { id: 'liquid:enthalpyFormation298_J_mol', symbol: 'ΔH', subscript: 'f', superscript: '°298', name: 'enthalpy of formation, liquid', value: 31600, unit: 'J/mol' },
    ]);
  });
});
