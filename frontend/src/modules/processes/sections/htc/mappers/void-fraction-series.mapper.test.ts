import { describe, expect, it } from 'vitest';
import { dimensionlessResult } from '../../../../../../tests/fixtures/inputs/dimensionless-result';
import { toVoidFractionSeries } from './void-fraction-series.mapper';

const BED = { U_mf_m_s: 0.5, U_t_m_s: 10, U_mf_supplied: false, voidage: 0.49, h_wall_W_m2K: 328, h_particle_W_m2K: 492, regime: 'fluidized' };

describe('htc › void-fraction-series', () => {
  it('pairs the velocity with the void fraction and skips failed points', () => {
    expect(
      toVoidFractionSeries([
        { w_m_s: 1.2, result: dimensionlessResult({ h_W_m2K: 328, fluidizedBed: BED }) },
        { w_m_s: 20, error: new Error('failed') },
        { w_m_s: 5, result: dimensionlessResult() },
      ]),
    ).toEqual([[1.2, 0.49]]);
  });
});
