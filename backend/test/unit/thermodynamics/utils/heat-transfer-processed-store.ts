import * as fs from 'fs';
import * as path from 'path';

/**
 * Reads accepted heat-transfer JSON under `shared/processed/heat-transfer`.
 * Cache only; the nucleate-boiling specs use this as the dataset source.
 */
export class HeatTransferProcessedStore {
  private static fileCache = new Map<string, unknown>();

  /**
   * Dataset root: nearest ancestor that contains
   * `shared/processed/heat-transfer/nucleate-boiling-htc/checkpoints.json`.
   */
  static dir(): string {
    for (let dir = __dirname; ; dir = path.dirname(dir)) {
      const candidate = path.join(dir, 'shared', 'processed', 'heat-transfer');
      if (fs.existsSync(path.join(candidate, 'nucleate-boiling-htc', 'checkpoints.json'))) {
        return candidate;
      }
      if (path.dirname(dir) === dir) {
        throw new Error(`heat-transfer directory not found above ${__dirname}`);
      }
    }
  }

  static load<T>(relativePath: string): T {
    const cached = HeatTransferProcessedStore.fileCache.get(relativePath);
    if (cached !== undefined) return cached as T;
    const fullPath = path.join(HeatTransferProcessedStore.dir(), relativePath);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`heat-transfer file missing: ${relativePath}`);
    }
    const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as T;
    HeatTransferProcessedStore.fileCache.set(relativePath, parsed);
    return parsed;
  }

  static tableById<T extends { id: string }>(tables: T[], id: string): T {
    const table = tables.find((row) => row.id === id);
    if (!table) throw new Error(`heat-transfer table missing: ${id}`);
    return table;
  }
}
