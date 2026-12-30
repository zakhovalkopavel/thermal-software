import { describe, expect, it } from 'vitest';
import { htcSetSubcooling } from './htc-set-subcooling.mapper';

describe('htcSetSubcooling', () => {
  it('prefers the stored subcooling, then the bath temperature', () => {
    expect(htcSetSubcooling({ bulkSubcoolingK: 0, saturationK: 373, bathTemperatureK: 300 })).toBe(0);
    expect(htcSetSubcooling({ saturationK: 373, bathTemperatureK: 293 })).toBe(80);
  });

  it('is undefined when the source gives neither', () => {
    expect(htcSetSubcooling({ saturationK: 373 })).toBeUndefined();
  });
});
