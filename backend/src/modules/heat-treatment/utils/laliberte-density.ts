import * as fs from 'fs';
import * as path from 'path';
import { LaliberteDensityCoefficients } from '../types/laliberte-density-coefficients.type';
import { SolutionDensityDataset } from '../types/solution-density-dataset.type';

/**
 * Laliberté–Cooper 2004 apparent specific volume and solution density.
 *
 * v_app = (w + c2 + c3·t) / ((c0·w + c1) · exp(10⁻⁶ · (t + c4)²))
 * ρ = 1 / ((1 − w) / ρ_water + w · v_app)
 *
 * t is °C, w is mass fraction, v_app is m³/kg, densities are kg/m³.
 * ρ_water is an input: the dataset does not store the sheet's water-density column.
 * The arithmetic does not clip to validRange.
 */
export class LaliberteDensity {
  /** Printed factor in exp(scale · (t + c4)²). */
  private static readonly EXPONENT_SCALE = 1e-6;

  static apparentSpecificVolume(
    massFraction: number,
    temperatureC: number,
    coefficients: LaliberteDensityCoefficients,
  ): number | undefined {
    if (!LaliberteDensity.usableFraction(massFraction, temperatureC)) return undefined;
    const linear = coefficients.c0 * massFraction + coefficients.c1;
    if (linear === 0) return undefined;
    const exponent = Math.exp(
      LaliberteDensity.EXPONENT_SCALE * (temperatureC + coefficients.c4) ** 2,
    );
    if (!Number.isFinite(exponent) || exponent === 0) return undefined;
    const volume = (massFraction + coefficients.c2 + coefficients.c3 * temperatureC)
      / (linear * exponent);
    return Number.isFinite(volume) ? volume : undefined;
  }

  static density(
    massFraction: number,
    temperatureC: number,
    waterDensityKgM3: number,
    coefficients: LaliberteDensityCoefficients,
  ): number | undefined {
    if (!Number.isFinite(waterDensityKgM3) || waterDensityKgM3 <= 0) return undefined;
    const apparent = LaliberteDensity.apparentSpecificVolume(
      massFraction,
      temperatureC,
      coefficients,
    );
    if (apparent === undefined) return undefined;
    const specific = (1 - massFraction) / waterDensityKgM3 + massFraction * apparent;
    if (!(specific > 0) || !Number.isFinite(specific)) return undefined;
    return 1 / specific;
  }

  /** Apply the coefficients stored on one solute dataset. */
  static densityFromDataset(
    dataset: SolutionDensityDataset,
    massFraction: number,
    temperatureC: number,
    waterDensityKgM3: number,
  ): number | undefined {
    return LaliberteDensity.density(
      massFraction,
      temperatureC,
      waterDensityKgM3,
      dataset.coefficients,
    );
  }

  /**
   * Load `shared/processed/solution/density/<formula>.json` and apply its coefficients.
   * The file name is the printed formula, parentheses included.
   */
  static densityForSolute(
    solute: string,
    massFraction: number,
    temperatureC: number,
    waterDensityKgM3: number,
  ): number | undefined {
    const dataset = LaliberteDensity.loadDataset(solute);
    if (!dataset) return undefined;
    return LaliberteDensity.densityFromDataset(
      dataset,
      massFraction,
      temperatureC,
      waterDensityKgM3,
    );
  }

  static loadDataset(solute: string): SolutionDensityDataset | undefined {
    const file = path.join(LaliberteDensity.densityDir(), `${solute}.json`);
    if (!fs.existsSync(file)) return undefined;
    return JSON.parse(fs.readFileSync(file, 'utf8')) as SolutionDensityDataset;
  }

  private static densityDir(): string {
    for (let dir = __dirname; ; dir = path.dirname(dir)) {
      const candidate = path.join(dir, 'shared', 'processed', 'solution', 'density');
      if (fs.existsSync(candidate)) return candidate;
      if (path.dirname(dir) === dir) {
        throw new Error(`solution density directory not found above ${__dirname}`);
      }
    }
  }

  static withinFit(
    dataset: SolutionDensityDataset,
    massFraction: number,
    temperatureC: number,
  ): boolean {
    const range = dataset.validRange;
    return temperatureC >= range.temperatureMinC
      && temperatureC <= range.temperatureMaxC
      && massFraction >= range.massFractionMin
      && massFraction <= range.massFractionMax;
  }

  private static usableFraction(massFraction: number, temperatureC: number): boolean {
    return Number.isFinite(massFraction)
      && Number.isFinite(temperatureC)
      && massFraction >= 0
      && massFraction < 1;
  }
}
