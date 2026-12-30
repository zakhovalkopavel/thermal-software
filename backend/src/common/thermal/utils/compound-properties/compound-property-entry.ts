import { EquationValue } from '../../types/equation-value.type';
import { PreferredApprox } from './types/preferred-approx.type';

/**
 * Selects one equation from a compound property bucket.
 * Stateless — used by `CompoundPropertyResolver`.
 */
export class CompoundPropertyEntry {
  /** True when the equation publishes a finite range that covers T. */
  static coversTemperature(entry: EquationValue, T: number): boolean {
    return entry.min != null && entry.max != null && T >= entry.min && T <= entry.max;
  }

  /** True when the equation publishes a finite [min, max] (so out-of-range T can clamp). */
  static hasFiniteRange(entry: EquationValue): boolean {
    return entry.min != null && entry.max != null;
  }

  static resolve(
    bucket: { def: number; values: EquationValue[] },
    preferred?: PreferredApprox,
    T?: number,
  ): EquationValue {
    const { def, values } = bucket;
    if (preferred !== undefined) {
      if (typeof preferred === 'number') {
        return values[preferred] ?? values[def];
      }
      const byRef = values.find((v) => v.ref === preferred);
      return byRef ?? values[def];
    }

    if (T !== undefined && values.length > 0) {
      const defEntry = values[def];
      if (defEntry && CompoundPropertyEntry.coversTemperature(defEntry, T)) return defEntry;
      const covering = values.find((v) => CompoundPropertyEntry.coversTemperature(v, T));
      if (covering) return covering;
      // Outside every published window: clamp via a ranged correlation rather than
      // an unbounded def (e.g. VDI quartic μ for CH4 goes negative above ~2200 K).
      if (defEntry && CompoundPropertyEntry.hasFiniteRange(defEntry)) return defEntry;
      const ranged = values.find((v) => CompoundPropertyEntry.hasFiniteRange(v));
      if (ranged) return ranged;
    }

    return values[def];
  }
}
