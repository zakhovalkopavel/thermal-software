import * as fs from 'fs';
import * as path from 'path';
import { SolutionCompound } from '../types/solution-compound.type';
import { SolutionPropertyCorrelation } from '../types/solution-property-correlation.type';

/**
 * Reads `shared/processed/solution/<source>/<compound>.json`.
 * One file holds every correlation for that compound.
 */
export class SolutionCompoundStore {
  static correlations(sourceDir: string): SolutionPropertyCorrelation[] {
    const dir = SolutionCompoundStore.dir(sourceDir);
    const names = fs.readdirSync(dir).filter((name) => name.endsWith('.json')).sort();
    const rows: SolutionPropertyCorrelation[] = [];
    for (const name of names) {
      const doc = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')) as SolutionCompound;
      if (!Array.isArray(doc.correlations)) {
        throw new Error(`solution compound ${sourceDir}/${name} has no correlations array`);
      }
      rows.push(...doc.correlations);
    }
    return rows;
  }

  private static dir(sourceDir: string): string {
    for (let current = __dirname; ; current = path.dirname(current)) {
      const candidate = path.join(current, 'shared', 'processed', 'solution', sourceDir);
      if (fs.existsSync(candidate)) return candidate;
      if (path.dirname(current) === current) {
        throw new Error(`solution source ${sourceDir} not found above ${__dirname}`);
      }
    }
  }
}
