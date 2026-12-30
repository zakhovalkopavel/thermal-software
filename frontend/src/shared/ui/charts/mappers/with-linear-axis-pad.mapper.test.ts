import { describe, expect, it } from 'vitest';
import { withLinearAxisPad } from './with-linear-axis-pad.mapper';

describe('charts › withLinearAxisPad', () => {
  it('sets padded ends on a linear axis without explicit limits', () => {
    const padded = withLinearAxisPad({ title: 'Cp', unit: 'J/(kg·K)' }, [520.33, 520.33]);
    expect(padded.title).toBe('Cp');
    expect(padded.unit).toBe('J/(kg·K)');
    expect(padded.min).toBeCloseTo(520.33 - 0.2 * 520.33);
    expect(padded.max).toBeCloseTo(520.33 + 0.2 * 520.33);
  });

  it('leaves a logarithmic axis unchanged', () => {
    const axis = { title: 'ρ', unit: 'kg/m³', type: 'logarithmic' as const };
    expect(withLinearAxisPad(axis, [1.7, 0.2])).toBe(axis);
  });

  it('keeps explicit axis ends', () => {
    const axis = { title: 'Liquid', unit: '%', min: 0, max: 100 };
    expect(withLinearAxisPad(axis, [12, 40])).toBe(axis);
  });
});
