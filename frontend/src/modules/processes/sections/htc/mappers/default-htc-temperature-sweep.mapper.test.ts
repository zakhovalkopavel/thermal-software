import { describe, expect, it } from 'vitest';
import { defaultHtcTemperatureSweep } from './default-htc-temperature-sweep.mapper';

describe('htc › default-temperature-sweep', () => {
  it('clamps the default bath sweep to the liquid window', () => {
    expect(
      defaultHtcTemperatureSweep(370, { capable: true, Tmin_K: 273.15, Tmax_K: 373.14 }),
    ).toMatchObject({ from_K: 350, to_K: 373 });
  });
});
