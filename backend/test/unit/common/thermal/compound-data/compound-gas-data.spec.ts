import { CompoundGasBounds, CompoundGasData } from '../../../../../src/common/thermal/utils/compound-data';
import type { CompoundDataIndexEntry } from '../../../../../src/common/thermal/utils/compound-data';

const entry = (nasa7: string[], nasa9: string[] = []): CompoundDataIndexEntry =>
  ({ nasa7, nasa9 } as unknown as CompoundDataIndexEntry);

describe('CompoundGasData', () => {
  it('skips condensed species and keeps the first gas key', () => {
    expect(CompoundGasData.nasaKeys(entry(['CuSO4(s)']))).toEqual({});
    expect(CompoundGasData.nasaKeys(entry(['CuSO4(s)', 'N2'], ['N2'])))
      .toEqual({ nasa7Key: 'N2', nasa9Key: 'N2' });
    expect(CompoundGasData.nasaKeys(entry(['not a species']))).toEqual({});
  });

  it('does not offer a gas state for a compound with solid NASA data only', () => {
    expect(CompoundGasData.hasNasa(entry(['CuSO4(s)']))).toBe(false);
    expect(CompoundGasBounds.hasGasData(entry(['CuSO4(s)']))).toBe(false);
    expect(CompoundGasBounds.hasGasData(entry(['N2']))).toBe(true);
  });
});
