/**
 * Decomposition temperature: experimental hard-caps phase windows; estimated is soft only.
 */

import { CompoundDecomposition } from '../../../../../src/common/thermal/utils/compound-data/compound-decomposition';
import { CompoundGasConstants } from '../../../../../src/common/thermal/utils/compound-data/compound-gas-constants';
import type { CompoundDataRecord } from '../../../../../src/common/thermal/utils/compound-data/types/record/compound-data-record.type';

describe('CompoundDecomposition', () => {
  it('reads the first numeric experimental decomposition temperature', () => {
    const record = {
      properties: {
        decompositionTemperature: [{ value: 950 }, { value: 1000 }],
      },
    } as CompoundDataRecord;
    expect(CompoundDecomposition.temperature_K(record)).toBe(950);
  });

  it('reads estimated decomposition temperature independently of experimental', () => {
    const record = {
      properties: {
        decompositionTemperature: [{ value: 950 }],
        estimatedDecompositionTemperature: [{ value: 880 }],
      },
    } as CompoundDataRecord;
    expect(CompoundDecomposition.temperature_K(record)).toBe(950);
    expect(CompoundDecomposition.estimatedTemperature_K(record)).toBe(880);
  });

  it('returns null when decomposition temperatures are unpublished', () => {
    expect(CompoundDecomposition.temperature_K({} as CompoundDataRecord)).toBeNull();
    expect(CompoundDecomposition.estimatedTemperature_K({} as CompoundDataRecord)).toBeNull();
  });

  it('caps Tmax by experimental Td only and builds a message only when Td is lower', () => {
    expect(CompoundDecomposition.capTmax(2000, 1200)).toBe(1200);
    expect(CompoundDecomposition.capTmax(1000, 1200)).toBe(1000);
    expect(CompoundDecomposition.capTmax(null, 1200)).toBe(1200);
    expect(CompoundDecomposition.capMessage(2000, 1200)).toMatch(/decomposition temperature/i);
    expect(CompoundDecomposition.capMessage(1000, 1200)).toBeUndefined();
  });

  it('builds a soft estimate message without capping', () => {
    expect(CompoundDecomposition.estimateMessage(900)).toMatch(/estimated decomposition/i);
    expect(CompoundDecomposition.estimateMessage(null)).toBeUndefined();
    expect(CompoundDecomposition.capTmax(2000, null)).toBe(2000);
  });

  it('exposes Td and Td (est.) on gas-constants when published (null when absent)', () => {
    const water = CompoundGasConstants.forCompound('water');
    expect(water).toHaveProperty('decompositionTemperature_K');
    expect(water).toHaveProperty('estimatedDecompositionTemperature_K');
    expect(
      water.decompositionTemperature_K === null
      || typeof water.decompositionTemperature_K === 'number',
    ).toBe(true);
    expect(
      water.estimatedDecompositionTemperature_K === null
      || typeof water.estimatedDecompositionTemperature_K === 'number',
    ).toBe(true);
  });
});
