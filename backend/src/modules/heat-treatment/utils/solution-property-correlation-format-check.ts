import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { FormatValidationIssue } from '../types/format-validation-issue.type';

const CONFIDENCE_VALUES = new Set(Object.values(HeatTreatmentConfidence));

/**
 * Validates fitted ``solution-property-correlation`` records.
 */
export class SolutionPropertyCorrelationFormatCheck {
  static check(record: Record<string, unknown>, issues: FormatValidationIssue[]): void {
    for (const key of ['solute', 'property', 'equation'] as const) {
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
    SolutionPropertyCorrelationFormatCheck.checkBasis(record.basis, issues);
    SolutionPropertyCorrelationFormatCheck.checkUnits(record.units, issues);
    SolutionPropertyCorrelationFormatCheck.checkCoefficients(record.coefficients, issues);
    SolutionPropertyCorrelationFormatCheck.checkValidRange(record.validRange, issues);
  }

  private static checkBasis(basis: unknown, issues: FormatValidationIssue[]): void {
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

  private static checkUnits(units: unknown, issues: FormatValidationIssue[]): void {
    if (units === null || typeof units !== 'object' || Array.isArray(units)) {
      issues.push({ path: 'units', message: 'units object is required' });
      return;
    }
    const entries = Object.entries(units as Record<string, unknown>);
    if (entries.length === 0) {
      issues.push({ path: 'units', message: 'units must list at least one key' });
    }
    for (const [key, value] of entries) {
      if (typeof value !== 'string' || value.length === 0) {
        issues.push({ path: `units.${key}`, message: 'unit must be a non-empty string' });
      }
    }
  }

  private static checkCoefficients(
    coefficients: unknown,
    issues: FormatValidationIssue[],
  ): void {
    if (
      coefficients === null
      || typeof coefficients !== 'object'
      || Array.isArray(coefficients)
    ) {
      issues.push({ path: 'coefficients', message: 'coefficients object is required' });
      return;
    }
    const entries = Object.entries(coefficients as Record<string, unknown>);
    if (entries.length === 0) {
      issues.push({ path: 'coefficients', message: 'coefficients must not be empty' });
      return;
    }
    for (const [key, value] of entries) {
      if (typeof value === 'number' && !Number.isNaN(value)) {
        continue;
      }
      if (Array.isArray(value) && value.length > 0 && value.every((v) => typeof v === 'number')) {
        continue;
      }
      issues.push({
        path: `coefficients.${key}`,
        message: 'coefficient must be a number or number[]',
      });
    }
  }

  private static checkValidRange(range: unknown, issues: FormatValidationIssue[]): void {
    if (range === null || typeof range !== 'object' || Array.isArray(range)) {
      issues.push({ path: 'validRange', message: 'validRange object is required' });
      return;
    }
    const r = range as Record<string, unknown>;
    for (const key of ['concentrationMin', 'concentrationMax'] as const) {
      if (typeof r[key] !== 'number' || Number.isNaN(r[key] as number)) {
        issues.push({ path: `validRange.${key}`, message: `${key} must be a number` });
      }
    }
  }
}
