import { describe, expect, it } from 'vitest';
import { HTC_UI } from '../constants/htc-ui.constants';
import { htcLiquidWindowTemperature } from './htc-liquid-window-temperature.mapper';

describe('htc › liquid-window-temperature', () => {
  it('keeps 20 °C when that point sits inside the water window', () => {
    expect(
      htcLiquidWindowTemperature({ capable: true, Tmin_K: 273.15, Tmax_K: 373.14 }),
    ).toEqual({
      T_fluid_K: HTC_UI.solutionBath_K,
      T_surface_K: HTC_UI.solutionBath_K + HTC_UI.solutionSweepDeltaT_K,
    });
  });

  it('uses the liquid-window midpoint when 20 °C is below melting', () => {
    const next = htcLiquidWindowTemperature({ capable: true, Tmin_K: 370.98, Tmax_K: 1157.12 });
    expect(next?.T_fluid_K).toBeCloseTo(0.5 * (370.98 + 1157.12), 8);
    expect(next?.T_surface_K).toBeCloseTo(next!.T_fluid_K + HTC_UI.solutionSweepDeltaT_K, 8);
  });

  it('returns null when the compound cannot form a liquid window', () => {
    expect(htcLiquidWindowTemperature({ capable: false, Tmin_K: 273.15, Tmax_K: 373.15 })).toBeNull();
  });
});
