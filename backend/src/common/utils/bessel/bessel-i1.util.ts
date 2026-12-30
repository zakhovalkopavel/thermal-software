/**
 * Modified Bessel function of the first kind, order 1: I₁(x).
 * SciPy equivalent: scipy.special.i1(x). Odd function.
 * Polynomial approximation, Abramowitz and Stegun 9.8.3–9.8.4.
 */
export function besselI1(x: number): number {
  const ax = Math.abs(x);
  let value: number;
  if (ax < 3.75) {
    const t = (x / 3.75) ** 2;
    value = ax * (0.5 + t * (0.87890594 + t * (0.51498869 + t * (0.15084934
      + t * (0.02658733 + t * (0.00301532 + t * 0.00032411))))));
  } else {
    const t = 3.75 / ax;
    const poly = 0.39894228 + t * (-0.03988024 + t * (-0.00362018
      + t * (0.00163801 + t * (-0.01031555 + t * (0.02282967
      + t * (-0.02895312 + t * (0.01787654 + t * -0.00420059)))))));
    value = (Math.exp(ax) / Math.sqrt(ax)) * poly;
  }
  return x < 0 ? -value : value;
}
