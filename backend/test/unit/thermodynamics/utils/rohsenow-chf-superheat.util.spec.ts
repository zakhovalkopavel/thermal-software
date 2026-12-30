import { rohsenowChfSuperheat } from '../../../../src/modules/thermodynamics/utils/rohsenow-chf-superheat.util';

describe('rohsenowChfSuperheat', () => {
  it('inverts the Rohsenow cubic flux law', () => {
    expect(rohsenowChfSuperheat(10, 1e5, 8e5)).toBeCloseTo(20, 10);
  });

  it('returns undefined when a flux or superheat is not positive', () => {
    expect(rohsenowChfSuperheat(0, 1e5, 8e5)).toBeUndefined();
    expect(rohsenowChfSuperheat(10, 0, 8e5)).toBeUndefined();
  });
});
