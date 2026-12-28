import { describe, expect, it } from 'vitest';
import { htcTemperatureInsideWindow } from './htc-temperature-inside-window.mapper';

const WATER = { capable: true, Tmin_K: 273.15, Tmax_K: 373.14 };

describe('htc › temperature-inside-window', () => {
  it('accepts a bath inside the liquid window', () => {
    expect(htcTemperatureInsideWindow(293.15, WATER)).toBe(true);
  });

  it('accepts conventional 373.15 K against a slightly lower Tb', () => {
    expect(htcTemperatureInsideWindow(373.15, WATER)).toBe(true);
  });

  it('rejects a bath outside the liquid window', () => {
    expect(htcTemperatureInsideWindow(250, WATER)).toBe(false);
    expect(htcTemperatureInsideWindow(400, WATER)).toBe(false);
  });
});
