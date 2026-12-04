import { RangeSampleGrid } from '../../../../src/common/utils/range-sample-grid';

describe('RangeSampleGrid', () => {
  it('returns inclusive endpoints', () => {
    expect(RangeSampleGrid.temperatures_K(300, 500, 3)).toEqual([300, 400, 500]);
  });

  it('collapses equal endpoints to one point', () => {
    expect(RangeSampleGrid.temperatures_K(400, 400, 21)).toEqual([400]);
  });

  it('means only finite values', () => {
    expect(RangeSampleGrid.mean([1, Number.NaN, 3])).toBe(2);
    expect(RangeSampleGrid.mean([])).toBeUndefined();
  });
});
