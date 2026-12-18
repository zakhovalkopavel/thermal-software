import * as fs from 'fs';
import * as path from 'path';
import { AseyevSurfaceTensionCoefficients } from '../types/aseyev-surface-tension-coefficients.type';
import { AseyevVaporPressureCoefficients } from '../types/aseyev-vapor-pressure-coefficients.type';

/**
 * Reads Aseyev coefficient files when the Surya build has written them.
 * A missing file is not a correlation: the caller refuses.
 */
export class AseyevMethodsDataset {
  static solutionDir(): string {
    for (let dir = __dirname; ; dir = path.dirname(dir)) {
      const candidate = path.join(dir, 'shared', 'processed', 'solution');
      if (fs.existsSync(candidate)) return candidate;
      if (path.dirname(dir) === dir) {
        throw new Error(`solution directory not found above ${__dirname}`);
      }
    }
  }

  static surfaceTensionFile(): string {
    return path.join(AseyevMethodsDataset.solutionDir(), 'aseyev-methods', 'surface-tension-coefficients.json');
  }

  static vaporPressureFile(): string {
    return path.join(AseyevMethodsDataset.solutionDir(), 'aseyev-methods', 'vapor-pressure-coefficients.json');
  }

  static readSurfaceTension(): AseyevSurfaceTensionCoefficients | undefined {
    return AseyevMethodsDataset.read(AseyevMethodsDataset.surfaceTensionFile());
  }

  static readVaporPressure(): AseyevVaporPressureCoefficients | undefined {
    return AseyevMethodsDataset.read(AseyevMethodsDataset.vaporPressureFile());
  }

  private static read<T>(file: string): T | undefined {
    if (!fs.existsSync(file)) return undefined;
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  }
}
