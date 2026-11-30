import { CompoundDataRecord } from './types/record/compound-data-record.type';

/**
 * Thermal decomposition limit from compound-data (when published).
 * Caps phase windows so properties are not offered above Td.
 */
export class CompoundDecomposition {
  /** First published decomposition temperature [K], or null when absent. */
  static temperature_K(record: CompoundDataRecord): number | null {
    const rows = record.properties?.decompositionTemperature;
    if (!rows?.length) return null;
    const value = rows.find((row) => typeof row.value === 'number')?.value;
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
  }

  /**
   * Upper bound of a phase window, capped by Td when both exist.
   * When only Td is known, it becomes Tmax.
   */
  static capTmax(Tmax_K: number | null, Td_K: number | null): number | null {
    if (Td_K == null) return Tmax_K;
    if (Tmax_K == null) return Td_K;
    return Math.min(Tmax_K, Td_K);
  }

  /** Message when Td lowers the phase ceiling. */
  static capMessage(TmaxBefore_K: number | null, Td_K: number | null): string | undefined {
    if (Td_K == null || TmaxBefore_K == null) return undefined;
    if (Td_K + 1e-9 >= TmaxBefore_K) return undefined;
    return `Capped at decomposition temperature (${Td_K.toFixed(2)} K); properties above Td are not shown.`;
  }
}
