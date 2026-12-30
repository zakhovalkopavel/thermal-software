import { describe, expect, it } from 'vitest';
import { htcResultTemperature } from './htc-result-temperature.mapper';

describe('htc › result temperature', () => {
  it('keeps kelvin result temperatures', () => {
    expect(htcResultTemperature(373.15, 'K')).toBe(373.15);
  });

  it('rounds °C result temperatures to an integer', () => {
    expect(htcResultTemperature(373.15, 'C')).toBe(100);
    expect(htcResultTemperature(1200, 'C')).toBe(927);
    expect(htcResultTemperature(390, 'C')).toBe(117);
  });
});
