import { EquationValue } from '../../types/equation-value.type';
import { CompoundData } from './compound-data';
import { CompoundDataEquationList } from './types/equation/compound-data-equation-list.type';
import { CompoundDataRecord } from './types/record/compound-data-record.type';

/**
 * Gas-phase equation extrema used by CompoundGasBounds.
 * Stateless.
 */
export class CompoundGasEquationSpan {
  static bucket(
    list: CompoundDataEquationList | undefined,
  ): { def: number; values: EquationValue[] } | undefined {
    if (!list?.values.length) return undefined;
    return {
      def: list.def ?? 0,
      values: list.values.map((row) => CompoundData.toEquationValue(row)),
    };
  }

  /** Overlapping gas correlation ceiling (min of published maxima). */
  static overlapMax(record: CompoundDataRecord): number | null {
    const maxima = CompoundGasEquationSpan.extrema(record, 'max');
    if (!maxima.length) return null;
    return Math.min(...maxima);
  }

  /** Widest gas correlation ceiling (max of published maxima). */
  static ceiling(record: CompoundDataRecord): number | null {
    const maxima = CompoundGasEquationSpan.extrema(record, 'max');
    if (!maxima.length) return null;
    return Math.max(...maxima);
  }

  /** Lowest gas correlation floor when Tb is unknown. */
  static floor(record: CompoundDataRecord): number | null {
    const minima = CompoundGasEquationSpan.extrema(record, 'min');
    if (!minima.length) return null;
    return Math.min(...minima);
  }

  private static extrema(record: CompoundDataRecord, edge: 'min' | 'max'): number[] {
    const buckets = [
      CompoundGasEquationSpan.bucket(record.equations?.heatCapacity?.gas),
      CompoundGasEquationSpan.bucket(record.equations?.viscosity?.gas),
      CompoundGasEquationSpan.bucket(record.equations?.thermalConductivity?.gas),
    ].filter(Boolean) as Array<{ def: number; values: EquationValue[] }>;

    const values: number[] = [];
    for (const bucket of buckets) {
      for (const row of bucket.values) {
        const edgeValue = edge === 'min' ? row.min : row.max;
        if (edgeValue != null && Number.isFinite(edgeValue)) values.push(edgeValue);
      }
    }
    return values;
  }
}
