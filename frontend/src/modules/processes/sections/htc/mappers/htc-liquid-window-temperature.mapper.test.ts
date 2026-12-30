import { describe, expect, it } from 'vitest';
import { htcLiquidWindowTemperature } from './htc-liquid-window-temperature.mapper';

describe('htc › liquid-window-temperature', () => {
  it('keeps 20 °C when that point sits inside the water window', () => {
    expect(
      htcLiquidWindowTemperature({ capable: true, Tmin_K: 273.15, Tmax_K: 373.14 }),
    ).toEqual({
      T_fluid_K: 293,
      T_surface_K: 313,
    });
  });

  it('writes integer Celsius presets as the matching kelvin', () => {
    expect(
      htcLiquidWindowTemperature({ capable: true, Tmin_K: 273.15, Tmax_K: 373.14 }, 'C'),
    ).toEqual({
      T_fluid_K: 293.15,
      T_surface_K: 313.15,
    });
  });

  it('uses the liquid-window midpoint when 20 °C is below melting', () => {
    const next = htcLiquidWindowTemperature({ capable: true, Tmin_K: 370.98, Tmax_K: 1157.12 });
    expect(next?.T_fluid_K).toBe(764);
    expect(next?.T_surface_K).toBe(784);
  });

  it('returns null when the compound cannot form a liquid window', () => {
    expect(htcLiquidWindowTemperature({ capable: false, Tmin_K: 273.15, Tmax_K: 373.15 })).toBeNull();
  });
});
