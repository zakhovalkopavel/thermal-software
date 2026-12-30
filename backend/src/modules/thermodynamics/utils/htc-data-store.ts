import * as fs from 'fs';
import * as path from 'path';
import { HTC_DATA } from '../constants/htc-data.constants';
import { HtcDataFluid } from '../types/htc-data-fluid.type';
import { HtcDataIndexEntry } from '../types/htc-data-index-entry.type';

/** Reads `shared/processed/htc-data`. Parsed files are cached. */
export class HtcDataStore {
  private static indexCache: Record<string, HtcDataIndexEntry> | undefined;
  private static fluidCache = new Map<string, HtcDataFluid>();

  /** Fluids with measured data, by compound id. */
  static index(): Record<string, HtcDataIndexEntry> {
    HtcDataStore.indexCache ??= HtcDataStore.read<{ fluids: Record<string, HtcDataIndexEntry> }>(
      HTC_DATA.INDEX_FILE,
    ).fluids;
    return HtcDataStore.indexCache;
  }

  /** Sets of one fluid, or undefined when nothing is measured for it. */
  static fluid(compoundId: string): HtcDataFluid | undefined {
    const entry = Object.entries(HtcDataStore.index()).find(([id]) => id === compoundId)?.[1];
    if (!entry) return undefined;
    const cached = HtcDataStore.fluidCache.get(compoundId);
    if (cached) return cached;
    const fluid = HtcDataStore.read<HtcDataFluid>(entry.file);
    HtcDataStore.fluidCache.set(compoundId, fluid);
    return fluid;
  }

  static resetCache(): void {
    HtcDataStore.indexCache = undefined;
    HtcDataStore.fluidCache.clear();
  }

  private static read<T>(file: string): T {
    return JSON.parse(fs.readFileSync(path.join(HtcDataStore.dir(), file), 'utf8')) as T;
  }

  /** Nearest ancestor of this module that holds the dataset. */
  private static dir(): string {
    for (let dir = __dirname; ; dir = path.dirname(dir)) {
      const candidate = path.join(dir, 'shared', ...HTC_DATA.DATASET_PATH);
      if (fs.existsSync(path.join(candidate, HTC_DATA.INDEX_FILE))) return candidate;
      if (path.dirname(dir) === dir) throw new Error(`htc-data not found above ${__dirname}`);
    }
  }
}
