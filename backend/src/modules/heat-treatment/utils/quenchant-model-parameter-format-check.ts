import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { FormatValidationIssue } from '../types/format-validation-issue.type';

const CONFIDENCE_VALUES = new Set(Object.values(HeatTreatmentConfidence));

/**
 * Validates table-shaped ``quenchant-model-parameter`` records (``rows`` + ``units``).
 */
export class QuenchantModelParameterFormatCheck {
  static check(record: Record<string, unknown>, issues: FormatValidationIssue[]): void {
    for (const key of ['parameter', 'quenchantClass', 'conditions'] as const) {
      if (typeof record[key] !== 'string' || (record[key] as string).length === 0) {
        issues.push({ path: key, message: `${key} must be a non-empty string` });
      }
    }
    if (!CONFIDENCE_VALUES.has(record.confidence as HeatTreatmentConfidence)) {
      issues.push({
        path: 'confidence',
        message: `confidence must be one of ${[...CONFIDENCE_VALUES].join(', ')}`,
      });
    }
    QuenchantModelParameterFormatCheck.checkBasis(record.basis, issues);
    const unitKeys = QuenchantModelParameterFormatCheck.checkUnits(record.units, issues);
    if (record.entries !== undefined) {
      issues.push({ path: 'entries', message: 'use rows[] (table layout), not entries[]' });
    }
    if (!Array.isArray(record.rows) || record.rows.length === 0) {
      issues.push({ path: 'rows', message: 'rows must be a non-empty array' });
      return;
    }
    record.rows.forEach((raw, index) => {
      QuenchantModelParameterFormatCheck.checkRow(
        raw,
        `rows[${index}]`,
        unitKeys,
        issues,
      );
    });
    QuenchantModelParameterFormatCheck.checkEquations(record.equations, issues);
    QuenchantModelParameterFormatCheck.checkCalibrationError(
      record.calibrationError,
      issues,
    );
  }

  private static checkCalibrationError(
    calibrationError: unknown,
    issues: FormatValidationIssue[],
  ): void {
    if (calibrationError === undefined) {
      return;
    }
    if (
      calibrationError === null ||
      typeof calibrationError !== 'object' ||
      Array.isArray(calibrationError)
    ) {
      issues.push({
        path: 'calibrationError',
        message: 'calibrationError must be an object of numeric uncertainties',
      });
      return;
    }
    const entries = Object.entries(calibrationError as Record<string, unknown>);
    if (entries.length === 0) {
      issues.push({
        path: 'calibrationError',
        message: 'calibrationError must list at least one column',
      });
      return;
    }
    for (const [key, value] of entries) {
      if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
        issues.push({
          path: `calibrationError.${key}`,
          message: 'uncertainty must be a non-negative number',
        });
      }
    }
  }

  private static checkEquations(
    equations: unknown,
    issues: FormatValidationIssue[],
  ): void {
    if (equations === undefined) {
      return;
    }
    if (!Array.isArray(equations) || equations.length === 0) {
      issues.push({
        path: 'equations',
        message: 'equations must be a non-empty array when present',
      });
      return;
    }
    equations.forEach((raw, index) => {
      if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
        issues.push({ path: `equations[${index}]`, message: 'must be an object' });
        return;
      }
      const eq = raw as Record<string, unknown>;
      for (const key of ['id', 'latex'] as const) {
        if (typeof eq[key] !== 'string' || (eq[key] as string).length === 0) {
          issues.push({
            path: `equations[${index}].${key}`,
            message: `${key} must be a non-empty string`,
          });
        }
      }
    });
  }

  private static checkBasis(
    basis: unknown,
    issues: FormatValidationIssue[],
  ): void {
    if (basis === null || typeof basis !== 'object' || Array.isArray(basis)) {
      issues.push({ path: 'basis', message: 'basis object is required' });
      return;
    }
    const b = basis as Record<string, unknown>;
    const hasRef = typeof b.ref === 'string' && b.ref.length > 0;
    const hasRun = typeof b.runId === 'string' && b.runId.length > 0;
    if (!hasRef && !hasRun) {
      issues.push({ path: 'basis', message: 'basis needs ref or runId' });
    }
  }

  private static checkUnits(
    units: unknown,
    issues: FormatValidationIssue[],
  ): string[] {
    if (units === null || typeof units !== 'object' || Array.isArray(units)) {
      issues.push({ path: 'units', message: 'units object is required' });
      return [];
    }
    const entries = Object.entries(units as Record<string, unknown>);
    if (entries.length === 0) {
      issues.push({ path: 'units', message: 'units must list at least one column' });
      return [];
    }
    const keys: string[] = [];
    for (const [key, value] of entries) {
      keys.push(key);
      if (typeof value !== 'string' || value.length === 0) {
        issues.push({ path: `units.${key}`, message: 'unit must be a non-empty string' });
      }
    }
    return keys;
  }

  private static checkRow(
    raw: unknown,
    path: string,
    unitKeys: string[],
    issues: FormatValidationIssue[],
  ): void {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
      issues.push({ path, message: 'row must be a plain object' });
      return;
    }
    const row = raw as Record<string, unknown>;
    const present = unitKeys.filter((key) => row[key] !== undefined);
    if (present.length === 0) {
      issues.push({ path, message: 'row needs at least one units column' });
    }
    for (const key of present) {
      if (typeof row[key] !== 'number' || Number.isNaN(row[key] as number)) {
        issues.push({ path: `${path}.${key}`, message: `${key} must be a number` });
      }
    }
    for (const [key, value] of Object.entries(row)) {
      if (unitKeys.includes(key)) {
        continue;
      }
      if (typeof value !== 'string' && typeof value !== 'number') {
        issues.push({
          path: `${path}.${key}`,
          message: 'label columns must be string or number',
        });
      }
    }
  }
}
