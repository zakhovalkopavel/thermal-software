import { FormatValidationIssue } from '../types/format-validation-issue.type';

const COEFFICIENT_TABLES = ['ions', 'salts', 'systems', 'conductivityPairs'] as const;

/**
 * Author-calculated tables used to test a formula. They are not measurements.
 */
export class SolutionConductivityCheckpointFormatCheck {
  static check(record: Record<string, unknown>, issues: FormatValidationIssue[]): void {
    for (const key of COEFFICIENT_TABLES) {
      if (key in record) {
        issues.push({ path: key, message: 'a checkpoint file has no coefficient table' });
      }
    }
    if ('measurements' in record) {
      issues.push({ path: 'measurements', message: 'a checkpoint file is not a measurement file' });
    }
    if (!Array.isArray(record.tables) || record.tables.length === 0) {
      issues.push({ path: 'tables', message: 'tables must be a non-empty array' });
      return;
    }
    record.tables.forEach((table, index) => {
      SolutionConductivityCheckpointFormatCheck.checkTable(table, index, issues);
    });
  }

  private static checkTable(row: unknown, index: number, issues: FormatValidationIssue[]): void {
    const path = `tables[${index}]`;
    const table = SolutionConductivityCheckpointFormatCheck.object(row, path, 'table', issues);
    if (table === undefined) return;
    SolutionConductivityCheckpointFormatCheck.requireText(table, 'id', issues, path);
    SolutionConductivityCheckpointFormatCheck.requireText(table, 'pages', issues, path);
    SolutionConductivityCheckpointFormatCheck.requireText(table, 'equation', issues, path);
    const width = Array.isArray(table.pressureColumns) ? table.pressureColumns.length : 0;
    if (table.pressureColumns !== undefined && (
      width === 0 || (table.pressureColumns as unknown[]).some((item) => typeof item !== 'string' || item === '')
    )) {
      issues.push({ path: `${path}.pressureColumns`, message: 'pressureColumns must be non-empty strings' });
    }
    if (!Array.isArray(table.mixtures) || table.mixtures.length === 0) {
      issues.push({ path: `${path}.mixtures`, message: 'mixtures must be a non-empty array' });
      return;
    }
    table.mixtures.forEach((mixture, mixtureIndex) => {
      SolutionConductivityCheckpointFormatCheck.checkMixture(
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
    columnCount: number,
    issues: FormatValidationIssue[],
  ): void {
    const mixture = SolutionConductivityCheckpointFormatCheck.object(row, path, 'mixture', issues);
    if (mixture === undefined) return;
    if (!Array.isArray(mixture.components) || mixture.components.length === 0) {
      issues.push({ path: `${path}.components`, message: 'components must be a non-empty array' });
    }
    if (!Array.isArray(mixture.points) || mixture.points.length === 0) {
      issues.push({ path: `${path}.points`, message: 'points must be a non-empty array' });
      return;
    }
    mixture.points.forEach((point, index) => {
      SolutionConductivityCheckpointFormatCheck.checkPoint(
        point,
        `${path}.points[${index}]`,
        columnCount,
        issues,
      );
    });
  }

  private static checkPoint(
    row: unknown,
    path: string,
    columnCount: number,
    issues: FormatValidationIssue[],
  ): void {
    const point = SolutionConductivityCheckpointFormatCheck.object(row, path, 'point', issues);
    if (point === undefined) return;
    SolutionConductivityCheckpointFormatCheck.requireNumber(point, 'temperatureK', issues, path);
    const value = point.thermalConductivity;
    if (columnCount > 0) {
      const matches = Array.isArray(value)
        && value.length === columnCount
        && value.every((item) => typeof item === 'number');
      if (!matches) {
        issues.push({
          path: `${path}.thermalConductivity`,
          message: 'thermalConductivity must have one number per pressureColumns entry',
        });
      }
      return;
    }
    SolutionConductivityCheckpointFormatCheck.requireNumber(point, 'thermalConductivity', issues, path);
    SolutionConductivityCheckpointFormatCheck.requireNumber(point, 'pressureMPa', issues, path);
    if ('deltaTimes1e3' in point) {
      SolutionConductivityCheckpointFormatCheck.requireNumber(point, 'deltaTimes1e3', issues, path);
    }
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
