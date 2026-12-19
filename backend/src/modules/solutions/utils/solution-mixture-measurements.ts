import * as fs from 'fs';
import * as path from 'path';
import { SOLUTION_MEASUREMENT } from '../../heat-treatment/constants/solution-measurement.constants';
import { HeatTreatmentConfidence } from '../../heat-treatment/enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../../heat-treatment/enums/property-range-flag.enum';
import { PropertyPrediction } from '../../heat-treatment/types/property-prediction.type';
import { SolutionMeasurementPoint } from '../../heat-treatment/types/solution-measurement-point.type';
import { SolutionDataCompound } from '../../heat-treatment/types/solution-data-compound.type';
import { SolutionDataStore } from '../../heat-treatment/utils/solution-data-store';
import { SOLUTION_SALT_CATALOG } from '../constants/solution-salt-catalog.constants';
import { SolutionComponent } from '../types/solution-component.type';
import { SolutionDataIndex } from '../types/solution-data-index.type';

/**
 * Measured mixture points whose component salts and mass percents match.
 */
export class SolutionMixtureMeasurements {
  static complete(
    property: string,
    components: SolutionComponent[],
    temperatureK: number,
    pressurePa: number,
  ): PropertyPrediction {
    const points = SolutionMixtureMeasurements.list(property, components, pressurePa);
    const total = components.reduce((sum, row) => sum + row.massFraction, 0);
    const match = points.find((point) => (
      Math.abs(point.temperatureK - temperatureK) <= SOLUTION_MEASUREMENT.TEMPERATURE_MATCH_K
      && Math.abs(point.massFraction - total) <= SOLUTION_MEASUREMENT.MASS_FRACTION_MATCH
    ));
    const measuredNearby = SolutionMixtureMeasurements.closest(points, temperatureK, total);
    if (match) {
      return {
        flag: PropertyRangeFlag.InRange,
        value: match.value,
        unit: match.unit,
        ref: match.ref,
        page: match.page,
        confidence: HeatTreatmentConfidence.Measured,
        message: 'measured',
      };
    }
    return {
      flag: PropertyRangeFlag.Refused,
      value: null,
      measuredNearby,
      message: `No mixture model or matching measurement for ${property}`,
    };
  }

  private static closest(
    points: SolutionMeasurementPoint[],
    temperatureK: number,
    massFraction: number,
  ): SolutionMeasurementPoint | null {
    let best: SolutionMeasurementPoint | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const point of points) {
      const distance = Math.abs(point.temperatureK - temperatureK)
        + Math.abs(point.massFraction - massFraction);
      if (distance < bestDistance) {
        best = point;
        bestDistance = distance;
      }
    }
    return best;
  }

  private static list(
    property: string,
    components: SolutionComponent[],
    pressurePa: number,
  ): SolutionMeasurementPoint[] {
    const wanted = SolutionMixtureMeasurements.percentMap(components);
    const rows: SolutionMeasurementPoint[] = [];
    for (const compound of SolutionMixtureMeasurements.mixtureCompounds()) {
      const blocks = compound.experimental?.[property];
      if (!Array.isArray(blocks)) continue;
      for (const block of blocks) {
        rows.push(...SolutionMixtureMeasurements.fromBlock(block, wanted, pressurePa));
      }
    }
    return rows;
  }

  private static mixtureCompounds(): SolutionDataCompound[] {
    const index = JSON.parse(
      fs.readFileSync(path.join(SolutionDataStore.dataRoot(), 'index.json'), 'utf8'),
    ) as SolutionDataIndex;
    const out: SolutionDataCompound[] = [];
    for (const [formula, entry] of Object.entries(index.compounds.entries)) {
      if (!formula.includes(SOLUTION_SALT_CATALOG.MIXTURE_SEPARATOR)) continue;
      const file = path.join(SolutionDataStore.dataRoot(), entry.path);
      out.push(JSON.parse(fs.readFileSync(file, 'utf8')) as SolutionDataCompound);
    }
    return out;
  }

  private static fromBlock(
    block: unknown,
    wanted: Map<string, number>,
    pressurePa: number,
  ): SolutionMeasurementPoint[] {
    if (!block || typeof block !== 'object') return [];
    const record = block as Record<string, unknown>;
    const groups = record.groups;
    if (!Array.isArray(groups)) return [];
    const source = typeof record.source === 'string' ? record.source : undefined;
    const basis = record.basis && typeof record.basis === 'object'
      ? record.basis as { ref?: string; page?: number }
      : {};
    const rows: SolutionMeasurementPoint[] = [];
    for (const group of groups) {
      if (!group || typeof group !== 'object') continue;
      const groupRecord = group as Record<string, unknown>;
      if (!SolutionMixtureMeasurements.groupMatches(groupRecord.components, wanted)) continue;
      const total = [...wanted.values()].reduce((sum, value) => sum + value, 0)
        / SOLUTION_MEASUREMENT.PERCENT_PER_FRACTION;
      const points = groupRecord.points;
      if (!Array.isArray(points)) continue;
      for (const point of points) {
        const parsed = SolutionMixtureMeasurements.point(
          point,
          total,
          source,
          basis.ref,
          basis.page,
          pressurePa,
        );
        if (parsed) rows.push(parsed);
      }
    }
    return rows;
  }

  private static groupMatches(components: unknown, wanted: Map<string, number>): boolean {
    if (!Array.isArray(components) || components.length !== wanted.size) return false;
    const seen = new Set<string>();
    for (const row of components) {
      if (!row || typeof row !== 'object') return false;
      const item = row as { formula?: string; massPercent?: number };
      if (!item.formula || typeof item.massPercent !== 'number') return false;
      const expected = wanted.get(item.formula);
      if (expected === undefined) return false;
      if (Math.abs(item.massPercent - expected) > SOLUTION_MEASUREMENT.MASS_FRACTION_MATCH
        * SOLUTION_MEASUREMENT.PERCENT_PER_FRACTION) {
        return false;
      }
      seen.add(item.formula);
    }
    return seen.size === wanted.size;
  }

  private static point(
    raw: unknown,
    massFraction: number,
    source: string | undefined,
    ref: string | undefined,
    page: number | undefined,
    pressurePa: number,
  ): SolutionMeasurementPoint | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const point = raw as Record<string, unknown>;
    const temperatureK = typeof point.temperatureK === 'number'
      ? point.temperatureK
      : typeof point.temperatureC === 'number'
        ? point.temperatureC + SOLUTION_MEASUREMENT.CELSIUS_OFFSET_K
        : undefined;
    const value = SolutionMixtureMeasurements.numericValue(point);
    if (temperatureK === undefined || value === undefined) return undefined;
    if (typeof point.pressurePa === 'number'
      && Math.abs(point.pressurePa - pressurePa) > SOLUTION_MEASUREMENT.PRESSURE_MATCH_PA) {
      return undefined;
    }
    return {
      temperatureK,
      massFraction,
      value,
      unit: typeof point.unit === 'string' ? point.unit : '1',
      source,
      ref,
      page,
    };
  }

  private static numericValue(point: Record<string, unknown>): number | undefined {
    for (const key of [
      'thermalConductivity',
      'densityKgM3',
      'density',
      'viscosity',
      'heatCapacity',
      'surfaceTension',
      'value',
    ]) {
      if (typeof point[key] === 'number') return point[key] as number;
    }
    return undefined;
  }

  private static percentMap(components: SolutionComponent[]): Map<string, number> {
    return new Map(
      components.map((row) => [
        row.solute,
        row.massFraction * SOLUTION_MEASUREMENT.PERCENT_PER_FRACTION,
      ]),
    );
  }
}
