import { describe, expect, it } from 'vitest';
import { roundHtcTemperature } from './round-htc-temperature.mapper';

describe('htc › round-temperature', () => {
  it('drops binary noise from a converted temperature', () => {
    expect(roundHtcTemperature(293.27345599999995)).toBe(293.273456);
    expect(roundHtcTemperature(116.85000000000002)).toBe(116.85);
  });
});
