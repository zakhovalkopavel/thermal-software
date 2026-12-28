import { erfc } from '../../../../../src/common/utils/math';

describe('erfc', () => {
  it('returns 1 at zero', () => {
    expect(erfc(0)).toBeCloseTo(1, 6);
  });

  it('matches the complementary error function at 1', () => {
    expect(erfc(1)).toBeCloseTo(0.157299, 5);
  });

  it('is even about the origin through erfc(-x) = 2 - erfc(x)', () => {
    expect(erfc(-0.5)).toBeCloseTo(2 - erfc(0.5), 6);
  });
});
