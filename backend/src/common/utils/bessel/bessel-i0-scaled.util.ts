import { besselI0 } from './bessel-i0.util';

/**
 * Exponentially scaled I₀: exp(−|x|) I₀(x).
 * SciPy equivalent: scipy.special.i0e(x).
 */
export function besselI0Scaled(x: number): number {
  const ax = Math.abs(x);
  if (ax < 3.75) return Math.exp(-ax) * besselI0(x);
  const t = 3.75 / ax;
  const poly = 0.39894228 + t * (0.01328592 + t * (0.00225319
    + t * (-0.00157565 + t * (0.00916281 + t * (-0.02057706
    + t * (0.02635537 + t * (-0.01647633 + t * 0.00392377)))))));
  return poly / Math.sqrt(ax);
}
