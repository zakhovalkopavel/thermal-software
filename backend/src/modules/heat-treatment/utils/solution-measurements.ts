import { SOLUTION_MEASUREMENT } from '../constants/solution-measurement.constants';
import { SOLUTION_MEASUREMENT_UNITS } from '../constants/solution-measurement-units.constants';
import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../enums/property-range-flag.enum';
import { PropertyPrediction } from '../types/property-prediction.type';
import { SolutionMeasurementPoint } from '../types/solution-measurement-point.type';
import { SolutionPropertyQuery } from '../types/solution-property-query.type';
import { SolutionDataStore } from './solution-data-store';
import { SolutionMolality } from './solution-molality';

/**
 * Experimental solution-data points: SI flatten, match, closest measured point, API complete.
 */
export class SolutionMeasurements {
  /**
   * Always returns a property object. `value` is null when refused.
   * Default path: a matching measurement replaces the calculated value and
   * `measuredNearby` is omitted. Otherwise `measuredNearby` is the closest point.
   */
  static complete(
    property: string,
    query: SolutionPropertyQuery,
    prediction: PropertyPrediction,
    preferMeasured: boolean,
  ): PropertyPrediction {
    const points = SolutionMeasurements.list(query.solute, property, query.pressurePa);
    const measuredNearby = SolutionMeasurements.closest(
      points,
      query.temperatureK,
      query.massFraction,
    );
    const match = preferMeasured
      ? SolutionMeasurements.match(points, query.temperatureK, query.massFraction)
      : undefined;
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
    const inRange = prediction.flag === PropertyRangeFlag.InRange
      && typeof prediction.value === 'number'
      && Number.isFinite(prediction.value);
    return {
      flag: prediction.flag,
      value: inRange ? prediction.value ?? null : null,
      unit: prediction.unit,
      ref: prediction.ref,
      page: prediction.page,
      confidence: prediction.confidence,
      message: prediction.message,
      measuredNearby,
    };
  }

  static list(
    solute: string,
    property: string,
    pressurePa: number,
  ): SolutionMeasurementPoint[] {
    const blocks = SolutionDataStore.experimentalProperty(solute, property);
    if (!blocks) return [];
    const unit = SolutionMeasurements.siUnit(property);
    const rows: SolutionMeasurementPoint[] = [];
    for (const block of blocks) {
      rows.push(...SolutionMeasurements.fromBlock(solute, property, block, unit, pressurePa));
    }
    return rows;
  }

  private static match(
    points: SolutionMeasurementPoint[],
    temperatureK: number,
    massFraction: number,
  ): SolutionMeasurementPoint | undefined {
    let best: SolutionMeasurementPoint | undefined;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const point of points) {
      if (
        Math.abs(point.temperatureK - temperatureK) > SOLUTION_MEASUREMENT.TEMPERATURE_MATCH_K
        || Math.abs(point.massFraction - massFraction) > SOLUTION_MEASUREMENT.MASS_FRACTION_MATCH
      ) {
        continue;
      }
      const distance = SolutionMeasurements.distance(point, temperatureK, massFraction);
      if (distance < bestDistance) {
        best = point;
        bestDistance = distance;
      }
    }
    return best;
  }

  private static closest(
    points: SolutionMeasurementPoint[],
    temperatureK: number,
    massFraction: number,
  ): SolutionMeasurementPoint | null {
    let best: SolutionMeasurementPoint | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const point of points) {
      const distance = SolutionMeasurements.distance(point, temperatureK, massFraction);
      if (distance < bestDistance) {
        best = point;
        bestDistance = distance;
      }
    }
    return best;
  }

  private static distance(
    point: SolutionMeasurementPoint,
    temperatureK: number,
    massFraction: number,
  ): number {
    const dT = (point.temperatureK - temperatureK)
      / SOLUTION_MEASUREMENT.DISTANCE_TEMPERATURE_SCALE_K;
    const dW = (point.massFraction - massFraction)
      / SOLUTION_MEASUREMENT.DISTANCE_FRACTION_SCALE;
    return dT * dT + dW * dW;
  }

  private static fromBlock(
    solute: string,
    property: string,
    block: Record<string, unknown>,
    unit: string,
    pressurePa: number,
  ): SolutionMeasurementPoint[] {
    const groups = block.groups;
    if (!Array.isArray(groups)) return [];
    const source = typeof block.source === 'string' ? block.source : undefined;
    const basis = SolutionMeasurements.basis(block.basis);
    const units = SolutionMeasurements.record(block.units);
    const rows: SolutionMeasurementPoint[] = [];
    for (const group of groups) {
      const groupRecord = SolutionMeasurements.record(group);
      if (!groupRecord) continue;
      const massFraction = SolutionMeasurements.groupMassFraction(solute, groupRecord);
      if (massFraction === undefined) continue;
      const points = groupRecord.points;
      if (!Array.isArray(points)) continue;
      for (const point of points) {
        const pointRecord = SolutionMeasurements.record(point);
        if (!pointRecord) continue;
        if (!SolutionMeasurements.pressureAllowed(pointRecord, pressurePa)) continue;
        const temperatureK = SolutionMeasurements.temperatureK(pointRecord, source);
        const raw = SolutionMeasurements.rawValue(property, pointRecord);
        if (temperatureK === undefined || raw === undefined) continue;
        const value = SolutionMeasurements.toSi(property, raw, units);
        if (value === undefined) continue;
        rows.push({
          temperatureK,
          massFraction,
          value,
          unit,
          source,
          ref: basis.ref,
          page: basis.page,
        });
      }
    }
    return rows;
  }

  private static groupMassFraction(
    solute: string,
    group: Record<string, unknown>,
  ): number | undefined {
    if (typeof group.massFraction === 'number') return group.massFraction;
    if (typeof group.concentration === 'number') return group.concentration;
    if (typeof group.massPercent === 'number') {
      return group.massPercent / SOLUTION_MEASUREMENT.PERCENT_PER_FRACTION;
    }
    if (typeof group.molality === 'number') {
      return SolutionMolality.toMassFraction(solute, group.molality);
    }
    return SolutionMeasurements.componentMassFraction(solute, group.components);
  }

  private static componentMassFraction(
    solute: string,
    components: unknown,
  ): number | undefined {
    if (!Array.isArray(components) || components.length !== 1) return undefined;
    const row = SolutionMeasurements.record(components[0]);
    if (!row || row.formula !== solute || typeof row.massPercent !== 'number') {
      return undefined;
    }
    return row.massPercent / SOLUTION_MEASUREMENT.PERCENT_PER_FRACTION;
  }

  private static temperatureK(
    point: Record<string, unknown>,
    source: string | undefined,
  ): number | undefined {
    if (typeof point.temperatureK === 'number') return point.temperatureK;
    if (typeof point.temperatureC === 'number') {
      return point.temperatureC + SOLUTION_MEASUREMENT.CELSIUS_OFFSET_K;
    }
    if (typeof point.celsius === 'number') {
      return point.celsius + SOLUTION_MEASUREMENT.CELSIUS_OFFSET_K;
    }
    if (source === SOLUTION_MEASUREMENT.WATER_SALT_SOURCE) {
      return SOLUTION_MEASUREMENT.WATER_SALT_TEMPERATURE_K;
    }
    return undefined;
  }

  private static rawValue(
    property: string,
    point: Record<string, unknown>,
  ): number | undefined {
    const direct = point[property];
    if (typeof direct === 'number' && Number.isFinite(direct)) return direct;
    const aliases: Record<string, string[]> = {
      density: ['densityKgM3'],
      viscosity: ['viscosityMilliPas'],
      heatCapacity: ['heatCapacityKjKgK'],
    };
    for (const key of aliases[property] ?? []) {
      const value = point[key];
      if (typeof value === 'number' && Number.isFinite(value)) return value;
    }
    return undefined;
  }

  private static toSi(
    property: string,
    raw: number,
    units: Record<string, unknown> | undefined,
  ): number | undefined {
    let value = raw;
    if (property === 'viscosity' && !SolutionMeasurements.viscosityAlreadySi(units)) {
      value = raw * SOLUTION_MEASUREMENT.MPA_S_TO_PA_S;
    }
    if (property === 'heatCapacity' && !SolutionMeasurements.heatCapacityAlreadySi(units)) {
      value = raw * SOLUTION_MEASUREMENT.KJ_TO_J;
    }
    return Number.isFinite(value) ? value : undefined;
  }

  private static viscosityAlreadySi(units: Record<string, unknown> | undefined): boolean {
    const unit = units?.viscosity;
    return unit === 'Pa·s' || unit === 'Pa.s';
  }

  private static heatCapacityAlreadySi(units: Record<string, unknown> | undefined): boolean {
    const unit = units?.heatCapacity;
    return typeof unit === 'string' && unit.startsWith('J/');
  }

  private static pressureAllowed(
    point: Record<string, unknown>,
    pressurePa: number,
  ): boolean {
    if (typeof point.pressureMPa !== 'number') return true;
    const pointPa = point.pressureMPa * SOLUTION_MEASUREMENT.MPA_TO_PA;
    return Math.abs(pointPa - pressurePa) <= SOLUTION_MEASUREMENT.PRESSURE_MATCH_PA;
  }

  private static siUnit(property: string): string {
    const units = SOLUTION_MEASUREMENT_UNITS as Record<string, string>;
    return units[property] ?? '1';
  }

  private static basis(value: unknown): { ref?: string; page?: number } {
    const row = SolutionMeasurements.record(value);
    if (!row) return {};
    return {
      ref: typeof row.ref === 'string' ? row.ref : undefined,
      page: typeof row.page === 'number' ? row.page : undefined,
    };
  }

  private static record(value: unknown): Record<string, unknown> | undefined {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? value as Record<string, unknown>
      : undefined;
  }
}
