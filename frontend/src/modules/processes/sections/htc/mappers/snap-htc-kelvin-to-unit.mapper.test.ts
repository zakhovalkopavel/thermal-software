import { describe, expect, it } from 'vitest';
import { snapHtcKelvinToUnit } from './snap-htc-kelvin-to-unit.mapper';

describe('htc › snap-kelvin-to-unit', () => {
  it('rounds kelvin to an integer and leaves null unchanged', () => {
    expect(snapHtcKelvinToUnit(293.15, 'K')).toBe(293);
    expect(snapHtcKelvinToUnit(null, 'K')).toBeNull();
  });

  it('rounds to an integer °C and stores the matching kelvin', () => {
    expect(snapHtcKelvinToUnit(293.15, 'C')).toBe(293.15);
    expect(snapHtcKelvinToUnit(373.15, 'C')).toBe(373.15);
  });
});
