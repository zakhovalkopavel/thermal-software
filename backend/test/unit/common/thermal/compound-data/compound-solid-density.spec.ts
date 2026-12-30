import { CompoundSolidDensity } from '../../../../../src/common/thermal/utils/compound-data';
import type { CompoundDataRecord } from '../../../../../src/common/thermal/utils/compound-data';

const CRC = ['CRC95', 1, 'crcConstants'];
const MR = 0.1;
const record = (properties: object): CompoundDataRecord =>
  ({ Mr: MR, properties } as unknown as CompoundDataRecord);
const Tm = (value: number) => [{ value, ref: CRC }];
const Vm = [{ value: 4e-5, phase: 'solid', ref: CRC }];

describe('CompoundSolidDensity', () => {
  it('never returns a liquid density', () => {
    expect(CompoundSolidDensity.kgPerM3('aniline')).toBeUndefined();
  });

  it('prefers a row tagged solid', () => {
    const density = [{ value: 2000, ref: CRC }, { value: 2100, phase: 'solid', ref: CRC }];
    expect(CompoundSolidDensity.ofRecord(record({ density, meltingPoint: Tm(500) }))).toBe(2100);
  });

  it('uses a handbook row only when the compound is solid at 298 K', () => {
    const density = [{ value: 2000, ref: CRC }];
    expect(CompoundSolidDensity.ofRecord(record({ density, meltingPoint: Tm(500) }))).toBe(2000);
    expect(CompoundSolidDensity.ofRecord(record({ density, meltingPoint: Tm(200) }))).toBeUndefined();
    expect(CompoundSolidDensity.ofRecord(record({ density }))).toBeUndefined();
  });

  it('prefers M / Vm to a PubChem value, which comes last', () => {
    const density = [{ value: 54000, ref: 'pubchem931' }];
    expect(CompoundSolidDensity.ofRecord(record({ density, molarVolume: Vm, meltingPoint: Tm(500) }))).toBeCloseTo(2500, 6);
    expect(CompoundSolidDensity.ofRecord(record({ density, meltingPoint: Tm(500) }))).toBe(54000);
  });

  it('ignores a zero density', () => {
    expect(CompoundSolidDensity.ofRecord(record({
      density: [{ value: 0, ref: 'pubchem931' }], meltingPoint: Tm(500),
    }))).toBeUndefined();
  });
});
