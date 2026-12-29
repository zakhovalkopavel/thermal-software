import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { htcKobaskoCalculationInput } from './htc-kobasko-calculation-input.mapper';

describe('htc › kobasko-calculation-input', () => {
  it('keeps the object plate on a nucleate pool-boiling pack', () => {
    const input = htcKobaskoCalculationInput(
      { geometry: 'pool_boiling', compoundId: 'water', phase: 'liquid', T_surface_K: 385 },
      {
        ...HTC_DEFAULTS.draft,
        regime: 'nucleate',
        geometry: 'vertical_plate',
        dims: { b: 0.4 },
        fluidMode: 'liquid',
        T_initial_K: 1073.15,
        partRadius_m: 0.009,
      },
    );
    expect(input.kobasko).toEqual({
      objectGeometry: 'vertical_plate',
      objectDimensions: { b: 0.4 },
    });
  });
});
