import { SOLUTION_DATA_MODEL } from '../constants/solution-data-model.constants';
import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { LaliberteDensityCoefficients } from '../types/laliberte-density-coefficients.type';
import { SolutionDensityDataset } from '../types/solution-density-dataset.type';
import { SolutionDensityMeasurement } from '../types/solution-density-measurement.type';
import { SolutionDataStore } from './solution-data-store';

/**
 * Laliberté–Cooper 2004 apparent specific volume and solution density.
 *
 * v_app = (w + c2 + c3·t) / ((c0·w + c1) · exp(10⁻⁶ · (t + c4)²))
 * ρ = 1 / ((1 − w) / ρ_water + w · v_app)
 *
 * t is °C, w is mass fraction, v_app is m³/kg, densities are kg/m³.
 * ρ_water is an input: the dataset does not store the sheet's water-density column.
 * The arithmetic does not clip to validRange.
 * Coefficients load from compound-data → solution-data (not `solution/density/`).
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
   * Load Laliberté–Cooper 2004 coefficients from solution-data and apply them.
   * The solute id is the printed formula, parentheses included.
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
    const block = SolutionDataStore.soluteBlock(
      solute,
      'density',
      SOLUTION_DATA_MODEL.LALIBERTE_COOPER_2004,
    );
    if (!block?.coefficients) return undefined;
    const coefficients = block.coefficients as LaliberteDensityCoefficients;
    if (
      ![coefficients.c0, coefficients.c1, coefficients.c2, coefficients.c3, coefficients.c4]
        .every((value) => typeof value === 'number')
    ) {
      return undefined;
    }
    const range = block.validRange;
    if (
      !range
      || typeof range.temperatureMinC !== 'number'
      || typeof range.temperatureMaxC !== 'number'
      || typeof range.massFractionMin !== 'number'
      || typeof range.massFractionMax !== 'number'
    ) {
      return undefined;
    }
    const basisRef = block.basis?.ref ?? 'LaliberteCooper2004';
    return {
      format: { id: 'solution-density-dataset', version: 1 },
      id: `laliberte-cooper-2004-${solute}`,
      solute,
      property: 'density',
      equation: block.equation ?? '',
      coefficients,
      validRange: {
        temperatureMinC: range.temperatureMinC,
        temperatureMaxC: range.temperatureMaxC,
        massFractionMin: range.massFractionMin,
        massFractionMax: range.massFractionMax,
      },
      statistics: block.statistics ?? {},
      references: block.references ?? [],
      pages: block.pages ?? block.basis?.pages ?? [],
      units: block.units ?? {},
      confidence: HeatTreatmentConfidence.Fitted,
      basis: { ref: basisRef, page: block.basis?.page },
      rows: LaliberteDensity.measurementRows(solute),
    };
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

  private static measurementRows(solute: string): SolutionDensityMeasurement[] {
    const blocks = SolutionDataStore.experimentalProperty(solute, 'density') ?? [];
    const rows: SolutionDensityMeasurement[] = [];
    for (const block of blocks) {
      if (block.source !== 'laliberte-cooper-2004') continue;
      const groups = block.groups;
      if (!Array.isArray(groups)) continue;
      for (const group of groups) {
        if (!group || typeof group !== 'object') continue;
        const massFraction = (group as { massFraction?: number }).massFraction;
        const molality = (group as { molality?: number }).molality;
        const points = (group as { points?: Array<Record<string, number>> }).points;
        if (typeof massFraction !== 'number' || !Array.isArray(points)) continue;
        for (const point of points) {
          const temperatureC = point.temperatureC;
          const densityKgM3 = point.density ?? point.densityKgM3;
          if (typeof temperatureC !== 'number' || typeof densityKgM3 !== 'number') continue;
          const row: SolutionDensityMeasurement = {
            usedInFit: true,
            temperatureC,
            massFraction,
            densityKgM3,
            ref: '',
          };
          if (typeof molality === 'number') row.molality = molality;
          if (typeof point.apparentVolumeExpM3Kg === 'number') {
            row.apparentVolumeExpM3Kg = point.apparentVolumeExpM3Kg;
          }
          rows.push(row);
        }
      }
    }
    return rows;
  }

  private static usableFraction(massFraction: number, temperatureC: number): boolean {
    return Number.isFinite(massFraction)
      && Number.isFinite(temperatureC)
      && massFraction >= 0
      && massFraction < 1;
  }
}
