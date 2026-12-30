import { describe, expect, it } from 'vitest';
import { linearAxisPadLimits } from './linear-axis-pad-limits.mapper';

describe('charts › linearAxisPadLimits', () => {
  it('pads a nearly constant argon Cp series by 20 % of the extremes', () => {
    const limits = linearAxisPadLimits([520.330343, 520.330331, 520.330351]);
    expect(limits?.min).toBeCloseTo(520.330331 - 0.2 * 520.330331);
    expect(limits?.max).toBeCloseTo(520.330351 + 0.2 * 520.330351);
  });

  it('pads a varying positive series from the data extremes', () => {
    expect(linearAxisPadLimits([100, 200])).toEqual({ min: 80, max: 240 });
  });

  it('keeps a zero minimum at zero and pads the maximum', () => {
    expect(linearAxisPadLimits([0, 100])).toEqual({ min: 0, max: 120 });
  });

  it('pads negative values away from zero', () => {
    expect(linearAxisPadLimits([-100, -50])).toEqual({ min: -120, max: -40 });
  });

  it('returns null when every value is zero or missing', () => {
    expect(linearAxisPadLimits([])).toBeNull();
    expect(linearAxisPadLimits([0, 0])).toBeNull();
    expect(linearAxisPadLimits([Number.NaN])).toBeNull();
  });
});
