import { DECOMPOSITION_ESTIMATION } from './constants/decomposition-estimation.constants';
import { DECOMPOSITION_TEMPERATURE } from './constants/decomposition-temperature.constants';
import { CompoundDataRecord } from './types/record/compound-data-record.type';

/**
 * Thermal decomposition limits from compound-data.
 * Experimental Td hard-caps phase windows when it lies above the phase floor;
 * estimated Td is soft advisory only.
 */
export class CompoundDecomposition {
  /** First published experimental decomposition temperature [K], or null when absent. */
  static temperature_K(record: CompoundDataRecord): number | null {
    return CompoundDecomposition.firstPositive_K(record.properties?.decompositionTemperature);
  }

  /**
   * First published estimated decomposition temperature [K], or null when absent.
   * Written offline from sourced methods; may coexist with experimental Td.
   */
  static estimatedTemperature_K(record: CompoundDataRecord): number | null {
    return CompoundDecomposition.firstPositive_K(
      record.properties?.estimatedDecompositionTemperature,
    );
  }

  /**
   * Whether experimental Td may hard-cap this phase window.
   * Td at or below the phase floor (ambient artifacts, or Td ≈ Tm) is advisory only.
   * When the phase floor is unknown, the usual hard-cap still applies.
   */
  static hardCapsPhase(Td_K: number | null, Tmin_K: number | null): boolean {
    if (Td_K == null) return false;
    if (Tmin_K == null) return true;
    return Td_K > Tmin_K + DECOMPOSITION_TEMPERATURE.HARD_CAP_MARGIN_K;
  }

  /**
   * Upper bound of a phase window, capped by experimental Td when both exist.
   * When only experimental Td is known, it becomes Tmax. Estimated Td never caps.
   */
  static capTmax(Tmax_K: number | null, Td_K: number | null): number | null {
    if (Td_K == null) return Tmax_K;
    if (Tmax_K == null) return Td_K;
    return Math.min(Tmax_K, Td_K);
  }

  /**
   * Apply experimental Td to a phase ceiling when it lies above the phase floor.
   * Returns the (possibly capped) Tmax and an optional user-facing message.
   */
  static applyPhaseCap(
    Tmax_K: number | null,
    Td_K: number | null,
    Tmin_K: number | null,
  ): { Tmax_K: number | null; message?: string } {
    if (Td_K == null) return { Tmax_K };
    if (!CompoundDecomposition.hardCapsPhase(Td_K, Tmin_K)) {
      return {
        Tmax_K,
        message: DECOMPOSITION_TEMPERATURE.SKIP_CAP_MESSAGE.replace('{T}', Td_K.toFixed(2)),
      };
    }
    const capped = CompoundDecomposition.capTmax(Tmax_K, Td_K);
    return {
      Tmax_K: capped,
      message: CompoundDecomposition.capMessage(Tmax_K, Td_K),
    };
  }

  /** Message when experimental Td lowers the phase ceiling. */
  static capMessage(TmaxBefore_K: number | null, Td_K: number | null): string | undefined {
    if (Td_K == null || TmaxBefore_K == null) return undefined;
    if (Td_K + 1e-9 >= TmaxBefore_K) return undefined;
    return `Capped at decomposition temperature (${Td_K.toFixed(2)} K); properties above Td are not shown.`;
  }

  /** Soft advisory when an estimated Td is published (never used for hard cap). */
  static estimateMessage(TdEst_K: number | null): string | undefined {
    if (TdEst_K == null) return undefined;
    return DECOMPOSITION_ESTIMATION.SOFT_MESSAGE.replace('{T}', TdEst_K.toFixed(2));
  }

  private static firstPositive_K(
    rows: { value?: number }[] | undefined,
  ): number | null {
    if (!rows?.length) return null;
    const value = rows.find((row) => typeof row.value === 'number')?.value;
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
  }
}
