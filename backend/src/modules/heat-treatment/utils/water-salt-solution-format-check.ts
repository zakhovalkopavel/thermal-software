import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { FormatValidationIssue } from '../types/format-validation-issue.type';

const CONFIDENCE_VALUES = new Set(Object.values(HeatTreatmentConfidence));
const RESERVED_ROW_KEYS = new Set(['concentration', 'page', 'T']);

/**
 * Validates salt-grouped ``water-salt-solution`` records (table rows + units map).
 */
export class WaterSaltSolutionFormatCheck {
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
    WaterSaltSolutionFormatCheck.checkBasis(record.basis, 'basis', issues);
    WaterSaltSolutionFormatCheck.checkUnits(record.units, issues);
    const hasDatasetT = typeof record.T === 'number' && !Number.isNaN(record.T);
    if (record.T !== undefined && !hasDatasetT) {
      issues.push({ path: 'T', message: 'T must be a number when present' });
    }
    if (!Array.isArray(record.rows) || record.rows.length === 0) {
      issues.push({ path: 'rows', message: 'rows must be a non-empty array' });
      return;
    }
    if (record.points !== undefined) {
      issues.push({ path: 'points', message: 'use rows[] (table layout), not points[]' });
    }
    record.rows.forEach((raw, index) => {
      WaterSaltSolutionFormatCheck.checkRow(raw, `rows[${index}]`, hasDatasetT, issues);
    });
  }

  private static checkBasis(
    basis: unknown,
    path: string,
    issues: FormatValidationIssue[],
  ): void {
    if (basis === null || typeof basis !== 'object' || Array.isArray(basis)) {
      issues.push({ path, message: 'basis object is required' });
      return;
    }
    const b = basis as Record<string, unknown>;
    const hasRef = typeof b.ref === 'string' && b.ref.length > 0;
    const hasRun = typeof b.runId === 'string' && b.runId.length > 0;
    if (!hasRef && !hasRun) {
      issues.push({ path, message: 'basis needs ref or runId' });
    }
  }

  private static checkUnits(units: unknown, issues: FormatValidationIssue[]): void {
    if (units === null || typeof units !== 'object' || Array.isArray(units)) {
      issues.push({ path: 'units', message: 'units object is required' });
      return;
    }
    const entries = Object.entries(units as Record<string, unknown>);
    if (entries.length === 0) {
      issues.push({ path: 'units', message: 'units must list at least one property' });
      return;
    }
    for (const [key, value] of entries) {
      if (typeof value !== 'string' || value.length === 0) {
        issues.push({ path: `units.${key}`, message: 'unit must be a non-empty string' });
      }
    }
  }

  private static checkRow(
    raw: unknown,
    path: string,
    hasDatasetT: boolean,
    issues: FormatValidationIssue[],
  ): void {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
      issues.push({ path, message: 'row must be a plain object' });
      return;
    }
    const row = raw as Record<string, unknown>;
    if (typeof row.concentration !== 'number' || Number.isNaN(row.concentration)) {
      issues.push({ path: `${path}.concentration`, message: 'concentration must be a number' });
    }
    const propertyKeys = Object.keys(row).filter((key) => !RESERVED_ROW_KEYS.has(key));
    if (propertyKeys.length === 0) {
      issues.push({ path, message: 'row needs at least one property column' });
    }
    for (const key of propertyKeys) {
      if (typeof row[key] !== 'number' || Number.isNaN(row[key] as number)) {
        issues.push({ path: `${path}.${key}`, message: `${key} must be a number` });
      }
    }
    const hasRowT = typeof row.T === 'number' && !Number.isNaN(row.T as number);
    if (!hasDatasetT && !hasRowT) {
      issues.push({ path: `${path}.T`, message: 'T required on row when omitted at dataset level' });
    }
  }
}
