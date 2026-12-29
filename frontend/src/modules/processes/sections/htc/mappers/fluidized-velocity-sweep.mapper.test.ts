import { describe, expect, it } from 'vitest';
import { fluidizedVelocitySweep } from './fluidized-velocity-sweep.mapper';

describe('htc › fluidized-velocity-sweep', () => {
  it('rounds both ends into the fluidized range', () => {
    expect(fluidizedVelocitySweep({ U_mf_m_s: 0.5001, U_t_m_s: 10.11 })).toEqual({ from_m_s: 0.501, to_m_s: 10.1, points: 20 });
  });

  it('stays inside when a limit is already round', () => {
    expect(fluidizedVelocitySweep({ U_mf_m_s: 2, U_t_m_s: 18.5 })).toMatchObject({ from_m_s: 2.01, to_m_s: 18.4 });
  });

  it('covers fine particles with a wide range', () => {
    expect(fluidizedVelocitySweep({ U_mf_m_s: 0.007421, U_t_m_s: 3.7712 })).toMatchObject({ from_m_s: 0.00743, to_m_s: 3.77 });
  });
});
