/**
 * Aseyev vapor-pressure equations (3.2), (3.1), and water activity (2.32).
 * P* uses °C and mol/kg. P = P_w · 10^(Σ m_i P*_i). a_w = P / P_w.
 * The pure-water pressure is an argument: equations (2.33)–(2.38) are not
 * evaluated until those coefficients are stored.
 */
export class AseyevVaporPressure {
  static readonly EQUATIONS = ['3.2', '3.1', '2.32'] as const;

  static depression(celsius: number, molality: number, coefficients: readonly number[]): number | undefined {
    if (coefficients.length !== 6 || molality < 0 || !Number.isFinite(celsius)) return undefined;
    if (coefficients.some((value) => !Number.isFinite(value))) return undefined;
    const [w0, w1, w2, w3, w4, w5] = coefficients;
    const temperature = celsius;
    return w0
      + w1 * temperature
      + w2 * molality
      + w3 * temperature ** 2
      + w4 * molality * temperature
      + w5 * molality * temperature ** 2;
  }

  static pressure(
    waterPressurePa: number,
    terms: ReadonlyArray<{ molality: number; depression: number }>,
  ): number | undefined {
    if (!(waterPressurePa > 0)) return undefined;
    let exponent = 0;
    for (const term of terms) {
      if (term.molality < 0 || !Number.isFinite(term.depression)) return undefined;
      exponent += term.molality * term.depression;
    }
    const value = waterPressurePa * 10 ** exponent;
    if (!Number.isFinite(value) || value <= 0) return undefined;
    return value;
  }

  static waterActivity(pressurePa: number, waterPressurePa: number): number | undefined {
    if (!(pressurePa > 0) || !(waterPressurePa > 0)) return undefined;
    const activity = pressurePa / waterPressurePa;
    if (activity < 0 || activity > 1) return undefined;
    return activity;
  }
}
