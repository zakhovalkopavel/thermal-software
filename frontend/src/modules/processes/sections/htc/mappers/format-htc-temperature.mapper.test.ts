import { describe, expect, it } from 'vitest';
import { formatHtcTemperature } from './format-htc-temperature.mapper';

describe('htc › format-temperature', () => {
  it('keeps kelvin when the form unit is K', () => {
    expect(formatHtcTemperature(373.15, 'K')).toContain('K');
  });

  it('converts to integer °C when the form unit is C', () => {
    expect(formatHtcTemperature(373.15, 'C')).toContain('°C');
    expect(formatHtcTemperature(373.15, 'C')).toContain('100');
    expect(formatHtcTemperature(1200, 'C')).toContain('927');
  });
});
