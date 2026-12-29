import { describe, expect, it } from 'vitest';
import { fluidizedTemperatureSweep } from './fluidized-temperature-sweep.mapper';

const QUARTZ = { Tmin_K: 100, Tmax_K: 1983.15 };

describe('htc › fluidized-temperature-sweep', () => {
  it('spans 400 K on each side of a hot gas bed', () => {
    expect(fluidizedTemperatureSweep(1200, [QUARTZ])).toEqual({ from_K: 800, to_K: 1600, points: 20 });
  });

  it('starts at room temperature for a cold bed', () => {
    expect(fluidizedTemperatureSweep(300, [QUARTZ])).toMatchObject({ from_K: 293, to_K: 700 });
  });

  it('stops where the particle melts', () => {
    expect(fluidizedTemperatureSweep(1800, [QUARTZ]).to_K).toBeLessThanOrEqual(1983.15);
  });

  it('stays inside the liquid window', () => {
    const sweep = fluidizedTemperatureSweep(300, [QUARTZ, { Tmin_K: 273.15, Tmax_K: 373.14 }]);
    expect(sweep).toMatchObject({ from_K: 293, to_K: 373 });
  });

  it('works before the windows are loaded', () => {
    expect(fluidizedTemperatureSweep(1200, [undefined, null])).toMatchObject({ from_K: 800, to_K: 1600 });
  });
});
