import * as fs from 'fs';
import * as path from 'path';
import { HeatTreatmentDatasetKind } from '../enums/heat-treatment-dataset-kind.enum';
import { HeatTreatmentDatasetIndex } from '../types/heat-treatment-dataset-index.type';

/**
 * Filesystem access for `shared/processed/heat-treatment`.
 * Cache only; call `resetCache()` in tests.
 */
export class HeatTreatmentDataset {
  private static indexCache: HeatTreatmentDatasetIndex | undefined;
  private static fileCache = new Map<string, unknown>();

  /**
   * Dataset root: nearest ancestor that contains
   * `shared/processed/heat-treatment/index.json`.
   */
  static dir(): string {
    for (let dir = __dirname; ; dir = path.dirname(dir)) {
      const candidate = path.join(dir, 'shared', 'processed', 'heat-treatment');
      if (fs.existsSync(path.join(candidate, 'index.json'))) return candidate;
      if (path.dirname(dir) === dir) {
        throw new Error(`heat-treatment directory not found above ${__dirname}`);
      }
    }
  }

  static loadIndex(): HeatTreatmentDatasetIndex {
    HeatTreatmentDataset.indexCache ??= JSON.parse(
      fs.readFileSync(path.join(HeatTreatmentDataset.dir(), 'index.json'), 'utf8'),
    ) as HeatTreatmentDatasetIndex;
    return HeatTreatmentDataset.indexCache;
  }

  static listEntryIds(kind: HeatTreatmentDatasetKind): string[] {
    const bucket = HeatTreatmentDataset.loadIndex().kinds[kind];
    if (!bucket) return [];
    return Object.keys(bucket.entries);
  }

  static loadRecord<T>(kind: HeatTreatmentDatasetKind, id: string): T | undefined {
    const bucket = HeatTreatmentDataset.loadIndex().kinds[kind];
    const meta = bucket?.entries[id];
    if (!meta) return undefined;
    const cached = HeatTreatmentDataset.fileCache.get(meta.path);
    if (cached !== undefined) return cached as T;
    const fullPath = path.join(HeatTreatmentDataset.dir(), meta.path);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`heat-treatment file missing: ${meta.path}`);
    }
    const doc = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as T;
    HeatTreatmentDataset.fileCache.set(meta.path, doc);
    return doc;
  }

  static resetCache(): void {
    HeatTreatmentDataset.indexCache = undefined;
    HeatTreatmentDataset.fileCache.clear();
  }
}
