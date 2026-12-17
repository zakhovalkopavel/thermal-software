import { FormatValidationIssue } from '../types/format-validation-issue.type';

const COEFFICIENT_TABLES = ['ions', 'salts', 'systems', 'conductivityPairs'] as const;

/**
 * Measurement files cite each paper once and group points by table and mixture.
 */
export class SolutionConductivityMeasurementFormatCheck {
  static check(record: Record<string, unknown>, issues: FormatValidationIssue[]): void {
    for (const key of COEFFICIENT_TABLES) {
      if (key in record) {
        issues.push({ path: key, message: 'a measurement file has no coefficient table' });
      }
    }
    if ('measurements' in record) {
      issues.push({ path: 'measurements', message: 'group points under tables and mixtures' });
    }
    const sources = SolutionConductivityMeasurementFormatCheck.sourceIds(record.sources, issues);
    if (!Array.isArray(record.tables) || record.tables.length === 0) {
      issues.push({ path: 'tables', message: 'tables must be a non-empty array' });
      return;
    }
    record.tables.forEach((table, index) => {
      SolutionConductivityMeasurementFormatCheck.checkTable(table, index, sources, issues);
    });
  }

  private static sourceIds(value: unknown, issues: FormatValidationIssue[]): Set<string> {
    const ids = new Set<string>();
    if (!Array.isArray(value) || value.length === 0) {
      issues.push({ path: 'sources', message: 'sources must be a non-empty array' });
      return ids;
    }
    value.forEach((row, index) => {
      const path = `sources[${index}]`;
      const source = SolutionConductivityMeasurementFormatCheck.object(row, path, 'source', issues);
      if (source === undefined) return;
      SolutionConductivityMeasurementFormatCheck.requireText(source, 'id', issues, path);
      SolutionConductivityMeasurementFormatCheck.requireText(source, 'citedWork', issues, path);
      if (typeof source.id === 'string') ids.add(source.id);
    });
    return ids;
  }

  private static checkTable(
    row: unknown,
    index: number,
    sources: Set<string>,
    issues: FormatValidationIssue[],
  ): void {
    const path = `tables[${index}]`;
    const table = SolutionConductivityMeasurementFormatCheck.object(row, path, 'table', issues);
    if (table === undefined) return;
    if ('basis' in table) {
      issues.push({ path: `${path}.basis`, message: 'cite sources once, and put pages on the table' });
    }
    SolutionConductivityMeasurementFormatCheck.requireText(table, 'id', issues, path);
    SolutionConductivityMeasurementFormatCheck.requireText(table, 'pages', issues, path);
    if (typeof table.source !== 'string' || !sources.has(table.source)) {
      issues.push({ path: `${path}.source`, message: 'source must match a sources id' });
    }
    if (typeof table.nearSaturation !== 'boolean') {
      issues.push({ path: `${path}.nearSaturation`, message: 'nearSaturation must be boolean' });
    }
    const width = SolutionConductivityMeasurementFormatCheck.pressureCount(table.pressuresMPa, path, issues);
    if (!Array.isArray(table.mixtures) || table.mixtures.length === 0) {
      issues.push({ path: `${path}.mixtures`, message: 'mixtures must be a non-empty array' });
      return;
    }
    table.mixtures.forEach((mixture, mixtureIndex) => {
      SolutionConductivityMeasurementFormatCheck.checkMixture(
        mixture,
        `${path}.mixtures[${mixtureIndex}]`,
        width,
        issues,
      );
    });
  }

  private static checkMixture(
    row: unknown,
    path: string,
    pressureCount: number,
    issues: FormatValidationIssue[],
  ): void {
    const mixture = SolutionConductivityMeasurementFormatCheck.object(row, path, 'mixture', issues);
    if (mixture === undefined) return;
    if (!Array.isArray(mixture.components) || mixture.components.length === 0) {
      issues.push({ path: `${path}.components`, message: 'components must be a non-empty array' });
    } else {
      mixture.components.forEach((component, index) => {
        SolutionConductivityMeasurementFormatCheck.checkComponent(
          component,
          `${path}.components[${index}]`,
          issues,
        );
      });
    }
    if (!Array.isArray(mixture.points) || mixture.points.length === 0) {
      issues.push({ path: `${path}.points`, message: 'points must be a non-empty array' });
      return;
    }
    mixture.points.forEach((point, index) => {
      SolutionConductivityMeasurementFormatCheck.checkPoint(
        point,
        `${path}.points[${index}]`,
        pressureCount,
        issues,
      );
    });
  }

  private static checkComponent(row: unknown, path: string, issues: FormatValidationIssue[]): void {
    const component = SolutionConductivityMeasurementFormatCheck.object(row, path, 'component', issues);
    if (component === undefined) return;
    SolutionConductivityMeasurementFormatCheck.requireText(component, 'formula', issues, path);
    SolutionConductivityMeasurementFormatCheck.requireNumber(component, 'massPercent', issues, path);
  }

  private static checkPoint(
    row: unknown,
    path: string,
    pressureCount: number,
    issues: FormatValidationIssue[],
  ): void {
    const point = SolutionConductivityMeasurementFormatCheck.object(row, path, 'point', issues);
    if (point === undefined) return;
    if ('basis' in point || 'citedWork' in point || 'citedAs' in point) {
      issues.push({ path, message: 'cite the source on the table, not on the point' });
    }
    if ('thermalConductivityTimes1e3' in point) {
      issues.push({
        path: `${path}.thermalConductivityTimes1e3`,
        message: 'store thermalConductivity in W/(m·K), not the printed ×10³ integer',
      });
    }
    SolutionConductivityMeasurementFormatCheck.requireNumber(point, 'temperatureK', issues, path);
    const value = point.thermalConductivity;
    const scalar = typeof value === 'number' && !Number.isNaN(value);
    const series = Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === 'number');
    if (pressureCount === 0 ? !scalar : !series || (Array.isArray(value) && value.length !== pressureCount)) {
      issues.push({
        path: `${path}.thermalConductivity`,
        message: 'thermalConductivity must be one number, or one number per pressuresMPa entry',
      });
    }
  }

  private static pressureCount(value: unknown, path: string, issues: FormatValidationIssue[]): number {
    if (value === undefined) return 0;
    if (!Array.isArray(value) || value.length === 0 || value.some((item) => typeof item !== 'number')) {
      issues.push({ path: `${path}.pressuresMPa`, message: 'pressuresMPa must be a non-empty number array' });
      return 0;
    }
    return value.length;
  }

  private static object(
    row: unknown,
    path: string,
    name: string,
    issues: FormatValidationIssue[],
  ): Record<string, unknown> | undefined {
    if (row === null || typeof row !== 'object' || Array.isArray(row)) {
      issues.push({ path, message: `${name} must be an object` });
      return undefined;
    }
    return row as Record<string, unknown>;
  }

  private static requireText(
    record: Record<string, unknown>,
    key: string,
    issues: FormatValidationIssue[],
    prefix: string,
  ): void {
    if (typeof record[key] !== 'string' || (record[key] as string).length === 0) {
      issues.push({ path: `${prefix}.${key}`, message: `${key} must be a non-empty string` });
    }
  }

  private static requireNumber(
    record: Record<string, unknown>,
    key: string,
    issues: FormatValidationIssue[],
    prefix: string,
  ): void {
    if (typeof record[key] !== 'number' || Number.isNaN(record[key])) {
      issues.push({ path: `${prefix}.${key}`, message: `${key} must be a number` });
    }
  }
}
