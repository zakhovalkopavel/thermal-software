import { describe, expect, it } from 'vitest';
import { htcUsesTemperatureSweep } from './htc-boiling-plots.mapper';

describe('htc › boiling-plots', () => {
  it('uses a medium-temperature sweep for pool and film boiling', () => {
    expect(htcUsesTemperatureSweep('pool_boiling')).toBe(true);
    expect(htcUsesTemperatureSweep('film_boiling_horizontal_cylinder')).toBe(true);
  });

  it('keeps the velocity sweep for convection', () => {
    expect(htcUsesTemperatureSweep('pipe_circular')).toBe(false);
  });
});
