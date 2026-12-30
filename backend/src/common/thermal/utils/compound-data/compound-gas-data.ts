import { nasa7Species, nasa9Species } from '../nasa';
import { CompoundDataIndexEntry } from './types/dataset/compound-data-index-entry.type';

/** Phase labels of gas-phase species: `G` in nasa7.json, `gas` in nasa9.json */
const NASA_GAS_PHASES: readonly string[] = ['G', 'gas'];

/**
 * Gas-phase selection helpers for `CompoundValueBuilder.fromId` and the gas bounds.
 * Stateless — no DI.
 */
export class CompoundGasData {
  /**
   * First gas-phase NASA keys of an index entry. Condensed species (`…(s)`, `…(cr)`, `…(L)`) are
   * skipped, so solid or liquid thermo is never returned as gas.
   */
  static nasaKeys(meta: CompoundDataIndexEntry): { nasa7Key?: string; nasa9Key?: string } {
    const nasa7Key = meta.nasa7?.find((key) => CompoundGasData.isGas(() => nasa7Species(key).phase));
    const nasa9Key = meta.nasa9?.find((key) => CompoundGasData.isGas(() => nasa9Species(key).phase));
    return {
      ...(nasa7Key ? { nasa7Key } : {}),
      ...(nasa9Key ? { nasa9Key } : {}),
    };
  }

  /** True when the entry lists at least one gas-phase NASA species. */
  static hasNasa(meta: CompoundDataIndexEntry): boolean {
    const { nasa7Key, nasa9Key } = CompoundGasData.nasaKeys(meta);
    return Boolean(nasa7Key) || Boolean(nasa9Key);
  }

  /** Unknown species (lookup throws) are not gas. */
  private static isGas(phase: () => string): boolean {
    try {
      return NASA_GAS_PHASES.includes(phase());
    } catch {
      return false;
    }
  }
}
