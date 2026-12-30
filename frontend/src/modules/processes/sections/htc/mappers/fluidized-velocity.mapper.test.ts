import { describe, expect, it } from 'vitest';
import { fluidizedVelocity } from './fluidized-velocity.mapper';

const LIMITS = { U_mf_m_s: 0.5001, U_t_m_s: 10.11, U_hmax_m_s: 0.83512 };

describe('htc › fluidized-velocity', () => {
  it('starts at the velocity of the highest h', () => {
    expect(fluidizedVelocity(null, LIMITS)).toBe(0.835);
  });

  it('keeps a chosen velocity that fluidizes the bed', () => {
    expect(fluidizedVelocity(1.2, LIMITS)).toBe(1.2);
  });

  it('returns to the highest h when the chosen velocity leaves the range', () => {
    expect(fluidizedVelocity(0.05, LIMITS)).toBe(0.835);
    expect(fluidizedVelocity(20, LIMITS)).toBe(0.835);
  });

  it('stays inside the range, also without a known maximum', () => {
    expect(fluidizedVelocity(null, { ...LIMITS, U_hmax_m_s: 0.50011 })).toBe(0.501);
    expect(fluidizedVelocity(null, { U_mf_m_s: 0.5001, U_t_m_s: 10.11 })).toBe(2.25);
  });

  it('waits for the limits', () => {
    expect(fluidizedVelocity(20, undefined)).toBe(20);
    expect(fluidizedVelocity(null, undefined)).toBeNull();
  });
});
