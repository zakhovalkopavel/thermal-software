import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { FormatValidationIssue } from '../types/format-validation-issue.type';

const CONFIDENCE_VALUES = new Set(Object.values(HeatTreatmentConfidence));
const REQUIRED_ROW_KEYS = ['temperature', 'targetTemperature'] as const;

/**
 * Validates table-shaped ``quench-cooling-time-table`` records.
 */
export class QuenchCoolingTimeTableFormatCheck {
  static check(record: Record<string, unknown>, issues: FormatValidationIssue[]): void {
    if (typeof record.quenchant !== 'string' || record.quenchant.length === 0) {
      issues.push({ path: 'quenchant', message: 'quenchant must be a non-empty string' });
    }
    if (!CONFIDENCE_VALUES.has(record.confidence as HeatTreatmentConfidence)) {
      issues.push({
        path: 'confidence',
        message: `confidence must be one of ${[...CONFIDENCE_VALUES].join(', ')}`,
      });
    }
    if (record.entries !== undefined) {
      issues.push({ path: 'entries', message: 'use rows[] (table layout), not entries[]' });
    }
    QuenchCoolingTimeTableFormatCheck.checkUnits(record.units, issues);
    const hasBasis = QuenchCoolingTimeTableFormatCheck.checkOptionalBasis(record.basis, issues);
    if (!Array.isArray(record.rows) || record.rows.length === 0) {
      issues.push({ path: 'rows', message: 'rows must be a non-empty array' });
      return;
    }
    record.rows.forEach((raw, index) => {
      QuenchCoolingTimeTableFormatCheck.checkRow(raw, `rows[${index}]`, hasBasis, issues);
    });
  }

  private static checkUnits(units: unknown, issues: FormatValidationIssue[]): void {
    if (units === null || typeof units !== 'object' || Array.isArray(units)) {
      issues.push({ path: 'units', message: 'units object is required' });
      return;
    }
    for (const key of ['temperature', 'targetTemperature'] as const) {
      const value = (units as Record<string, unknown>)[key];
      if (typeof value !== 'string' || value.length === 0) {
        issues.push({ path: `units.${key}`, message: `${key} unit is required` });
      }
    }
  }

  private static checkOptionalBasis(
    basis: unknown,
    issues: FormatValidationIssue[],
  ): boolean {
    if (basis === undefined) {
      return false;
    }
    if (basis === null || typeof basis !== 'object' || Array.isArray(basis)) {
      issues.push({ path: 'basis', message: 'basis must be an object when present' });
      return false;
    }
    const b = basis as Record<string, unknown>;
    const hasRef = typeof b.ref === 'string' && b.ref.length > 0;
    const hasRun = typeof b.runId === 'string' && b.runId.length > 0;
    if (!hasRef && !hasRun) {
      issues.push({ path: 'basis', message: 'basis needs ref or runId' });
      return false;
    }
    return true;
  }

  private static checkRow(
    raw: unknown,
    path: string,
    hasBasis: boolean,
    issues: FormatValidationIssue[],
  ): void {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
      issues.push({ path, message: 'row must be a plain object' });
      return;
    }
    const row = raw as Record<string, unknown>;
    for (const key of REQUIRED_ROW_KEYS) {
      if (typeof row[key] !== 'number' || Number.isNaN(row[key] as number)) {
        issues.push({ path: `${path}.${key}`, message: `${key} must be a number` });
      }
    }
    const hasSurface = typeof row.timeSurface === 'number' && !Number.isNaN(row.timeSurface);
    const hasCenter = typeof row.timeCenter === 'number' && !Number.isNaN(row.timeCenter);
    if (!hasSurface && !hasCenter) {
      issues.push({
        path,
        message: 'row needs timeSurface and/or timeCenter',
      });
    }
    if (!hasBasis) {
      if (typeof row.ref !== 'string' || row.ref.length === 0) {
        issues.push({
          path: `${path}.ref`,
          message: 'ref required on row when file-level basis is omitted',
        });
      }
    }
  }
}
