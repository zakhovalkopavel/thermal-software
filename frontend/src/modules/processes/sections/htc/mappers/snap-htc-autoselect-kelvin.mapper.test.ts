import { describe, expect, it } from 'vitest';
import { snapHtcAutoselectKelvin } from './snap-htc-autoselect-kelvin.mapper';

const WATER = { Tmin_K: 273.15, Tmax_K: 373.14 };

describe('htc › snap-autoselect-kelvin', () => {
  it('writes integer kelvin for a 20 °C preset', () => {
    expect(snapHtcAutoselectKelvin(293.15, 'K')).toBe(293);
    expect(snapHtcAutoselectKelvin(313.15, 'K')).toBe(313);
  });

  it('writes integer Celsius as the matching kelvin', () => {
    expect(snapHtcAutoselectKelvin(293.15, 'C')).toBe(293.15);
    expect(snapHtcAutoselectKelvin(373.15, 'C')).toBe(373.15);
  });

  it('keeps a rounded window edge inside the liquid range', () => {
    expect(snapHtcAutoselectKelvin(273.15, 'K', WATER)).toBe(274);
    expect(snapHtcAutoselectKelvin(373.14, 'K', WATER)).toBe(373);
    expect(snapHtcAutoselectKelvin(273.15, 'C', WATER)).toBe(273.15);
    expect(snapHtcAutoselectKelvin(373.14, 'C', WATER)).toBe(373.15);
  });
});
