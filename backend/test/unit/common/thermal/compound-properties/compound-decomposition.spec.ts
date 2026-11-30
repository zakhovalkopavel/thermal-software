/**
 * Decomposition temperature caps phase windows and appears on gas-constants.
 */

import { CompoundDecomposition } from '../../../../../src/common/thermal/utils/compound-data/compound-decomposition';
import { CompoundGasConstants } from '../../../../../src/common/thermal/utils/compound-data/compound-gas-constants';
import type { CompoundDataRecord } from '../../../../../src/common/thermal/utils/compound-data/types/record/compound-data-record.type';

describe('CompoundDecomposition', () => {
  it('reads the first numeric decomposition temperature', () => {
    const record = {
      properties: {
        decompositionTemperature: [{ value: 950 }, { value: 1000 }],
      },
    } as CompoundDataRecord;
    expect(CompoundDecomposition.temperature_K(record)).toBe(950);
  });

  it('returns null when decomposition temperature is unpublished', () => {
    expect(CompoundDecomposition.temperature_K({} as CompoundDataRecord)).toBeNull();
  });

  it('caps Tmax by Td and builds a message only when Td is lower', () => {
    expect(CompoundDecomposition.capTmax(2000, 1200)).toBe(1200);
    expect(CompoundDecomposition.capTmax(1000, 1200)).toBe(1000);
    expect(CompoundDecomposition.capTmax(null, 1200)).toBe(1200);
    expect(CompoundDecomposition.capMessage(2000, 1200)).toMatch(/decomposition temperature/i);
    expect(CompoundDecomposition.capMessage(1000, 1200)).toBeUndefined();
  });

  it('exposes Td on gas-constants when published (null when absent)', () => {
    const water = CompoundGasConstants.forCompound('water');
    expect(water).toHaveProperty('decompositionTemperature_K');
    expect(
      water.decompositionTemperature_K === null
      || typeof water.decompositionTemperature_K === 'number',
    ).toBe(true);
  });
});

