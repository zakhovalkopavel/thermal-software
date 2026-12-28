import { describe, expect, it } from 'vitest';
import { htcDisplayToSi } from './htc-display-to-si.mapper';
import { htcSiToDisplay } from './htc-si-to-display.mapper';

const SI = { temperature: 'K' as const, pressure: 'Pa' as const };
const DISPLAY = { temperature: 'C' as const, pressure: 'bar' as const };

describe('htc › unit display', () => {
  it('leaves SI values unchanged when the form stays in K and Pa', () => {
    expect(htcSiToDisplay('T_fluid_K', 373.15, SI)).toBe(373.15);
    expect(htcSiToDisplay('P_Pa', 101_325, SI)).toBe(101_325);
  });

  it('rounds converted C and K temperatures and converts pressures to bar', () => {
    expect(htcSiToDisplay('T_surface_K', 373.15, DISPLAY)).toBe(100);
    expect(htcSiToDisplay('T_surface_K', 390, DISPLAY)).toBe(116.85);
    expect(htcSiToDisplay('T_fluid_K', 293.27345599999995, SI)).toBe(293.273456);
    expect(htcSiToDisplay('P_Pa', 100_000, DISPLAY)).toBe(1);
  });

  it('round-trips displayed °C and bar back to SI', () => {
    expect(htcDisplayToSi('T_fluid_K', 20, DISPLAY)).toBe(293.15);
    expect(htcDisplayToSi('T_fluid_K', 20.123456, DISPLAY)).toBe(293.273456);
    expect(htcDisplayToSi('Pc_Pa', 1.01325, DISPLAY)).toBeCloseTo(101_325, 6);
  });
});
