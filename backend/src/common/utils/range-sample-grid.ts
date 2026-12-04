/**
 * Equally spaced sample temperatures on a closed interval.
 * Stateless — no DI.
 */
export class RangeSampleGrid {
  /**
   * `count` points from `T_lo` to `T_hi` inclusive.
   * When T_lo === T_hi returns a single-point array.
   */
  static temperatures_K(T_lo: number, T_hi: number, count: number): number[] {
    if (count < 1) return [];
    if (T_lo === T_hi || count === 1) return [T_lo];
    const lo = Math.min(T_lo, T_hi);
    const hi = Math.max(T_lo, T_hi);
    const out: number[] = [];
    for (let i = 0; i < count; i += 1) {
      out.push(lo + ((hi - lo) * i) / (count - 1));
    }
    return out;
  }

  /** Arithmetic mean of finite values; undefined when none. */
  static mean(values: number[]): number | undefined {
    const finite = values.filter((v) => Number.isFinite(v));
    if (!finite.length) return undefined;
    return finite.reduce((sum, v) => sum + v, 0) / finite.length;
  }
}
