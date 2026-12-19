/**
 * Conde relative vapour pressure π = p_sol / p_H2O.
 * Powers and the Gaussian centre 0.1 / width 0.005 are the printed equation
 * (page image; the OCR math block omitted the carets).
 */
export class CondeRelativePressure {
  /** Printed Gaussian centre ξ in the π_25 correction. */
  private static readonly GAUSS_CENTER = 0.1;

  /** Printed Gaussian denominator in the π_25 correction. */
  private static readonly GAUSS_WIDTH = 0.005;

  /**
   * Water activity at mass fraction `xi` and reduced temperature `theta` = T/Tc.
   * The ξ → 0 limit is 1 (pure water); the printed powers are singular at 0.
   */
  static activity(xi: number, theta: number, pi: number[]): number {
    if (xi <= 0) return 1;
    const [p0, p1, p2, p3, p4, p5, p6, p7, p8, p9] = pi;
    const term = (scale: number, exponent: number): number =>
      (xi / scale) ** exponent;
    const A = 2 - (1 + term(p0, p1)) ** p2;
    const B = (1 + term(p3, p4)) ** p5 - 1;
    const pi25 = 1
      - (1 + term(p6, p7)) ** p8
      - p9 * Math.exp(-((xi - CondeRelativePressure.GAUSS_CENTER) ** 2)
        / CondeRelativePressure.GAUSS_WIDTH);
    return pi25 * (A + B * theta);
  }
}
