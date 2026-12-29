import { describe, expect, it } from 'vitest';
import { fluidizedVelocityWarning } from './fluidized-velocity-warning.mapper';

const LIMITS = { U_mf_m_s: 0.68, U_t_m_s: 11.9 };

describe('htc › fluidized-velocity-warning', () => {
  it('accepts a velocity between the limits', () => {
    expect(fluidizedVelocityWarning(1.2, LIMITS)).toBeNull();
  });

  it('names the limit that the velocity misses', () => {
    expect(fluidizedVelocityWarning(0.68, LIMITS)).toContain('more than 0.68 m/s');
    expect(fluidizedVelocityWarning(11.9, LIMITS)).toContain('less than 11.9 m/s');
  });

  it('stays silent without a velocity or limits', () => {
    expect(fluidizedVelocityWarning(null, LIMITS)).toBeNull();
    expect(fluidizedVelocityWarning(1.2, undefined)).toBeNull();
  });
});
