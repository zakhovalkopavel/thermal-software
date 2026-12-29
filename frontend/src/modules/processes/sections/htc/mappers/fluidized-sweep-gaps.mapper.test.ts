import { describe, expect, it } from 'vitest';
import { dimensionlessResult } from '../../../../../../tests/fixtures/inputs/dimensionless-result';
import { fluidizedSweepGaps } from './fluidized-sweep-gaps.mapper';

describe('htc › fluidized-sweep-gaps', () => {
  it('separates temperatures without fluidization from other failures', () => {
    expect(
      fluidizedSweepGaps([
        { T_fluid_K: 300, error: new Error('Fluidized-bed velocity is outside the fluidized range: fixed_bed.') },
        { T_fluid_K: 900, result: dimensionlessResult() },
        { T_fluid_K: 2100, error: new Error("Particle 'quartz_(SiO2)' is not solid at 2100 K.") },
      ]),
    ).toEqual({ notFluidized: 1, failed: 1 });
  });
});
