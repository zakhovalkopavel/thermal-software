import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { FormatValidationIssue } from '../types/format-validation-issue.type';

const CONFIDENCE_VALUES = new Set(Object.values(HeatTreatmentConfidence));

const COEFFICIENTS = ['c0', 'c1', 'c2', 'c3', 'c4'] as const;

const RANGE_KEYS = [
  'temperatureMinC',
  'temperatureMaxC',
  'massFractionMin',
  'massFractionMax',
] as const;

const ROW_NUMBERS = ['temperatureC', 'massFraction', 'densityKgM3'] as const;

/** Fit outputs and the sheet's water density. They are not stored. */
const OMITTED_ROW_FIELDS = [
  'apparentVolumeCalcM3Kg',
  'densityCalcKgM3',
  'densityResidualKgM3',
  'apparentVolumeResidualM3Kg',
  'densityResidualSquare',
  'waterDensityKgM3',
  'overflow',
] as const;

/**
 * Validates one Laliberté–Cooper ``solution-density-dataset`` file.
 */
export class SolutionDensityDatasetFormatCheck {
  static check(record: Record<string, unknown>, issues: FormatValidationIssue[]): void {
    for (const key of ['solute', 'property', 'equation'] as const) {
      SolutionDensityDatasetFormatCheck.requireString(record, key, issues);
    }
    if (!CONFIDENCE_VALUES.has(record.confidence as HeatTreatmentConfidence)) {
      issues.push({
        path: 'confidence',
        message: `confidence must be one of ${[...CONFIDENCE_VALUES].join(', ')}`,
      });
    }
    SolutionDensityDatasetFormatCheck.checkBasis(record.basis, issues);
    SolutionDensityDatasetFormatCheck.checkUnits(record.units, issues);
    SolutionDensityDatasetFormatCheck.checkCoefficients(record.coefficients, issues);
    SolutionDensityDatasetFormatCheck.checkValidRange(record.validRange, issues);
    SolutionDensityDatasetFormatCheck.checkPages(record.pages, 'pages', issues);
    SolutionDensityDatasetFormatCheck.checkReferences(record.references, issues);
    SolutionDensityDatasetFormatCheck.checkStatistics(record.statistics, issues);
    SolutionDensityDatasetFormatCheck.checkRows(record.rows, issues);
  }

  private static checkBasis(basis: unknown, issues: FormatValidationIssue[]): void {
    if (basis === null || typeof basis !== 'object' || Array.isArray(basis)) {
      issues.push({ path: 'basis', message: 'basis object is required' });
      return;
    }
    const ref = (basis as Record<string, unknown>).ref;
    if (typeof ref !== 'string' || ref.length === 0) {
      issues.push({ path: 'basis.ref', message: 'basis.ref is required' });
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
    const record = coefficients as Record<string, unknown>;
    for (const key of COEFFICIENTS) {
      if (typeof record[key] !== 'number' || Number.isNaN(record[key])) {
        issues.push({ path: `coefficients.${key}`, message: `${key} must be a number` });
      }
    }
  }

  private static checkValidRange(range: unknown, issues: FormatValidationIssue[]): void {
    if (range === null || typeof range !== 'object' || Array.isArray(range)) {
      issues.push({ path: 'validRange', message: 'validRange object is required' });
      return;
    }
    const record = range as Record<string, unknown>;
    for (const key of RANGE_KEYS) {
      if (typeof record[key] !== 'number' || Number.isNaN(record[key] as number)) {
        issues.push({ path: `validRange.${key}`, message: `${key} must be a number` });
      }
    }
  }

  private static checkPages(
    pages: unknown,
    path: string,
    issues: FormatValidationIssue[],
  ): void {
    if (!Array.isArray(pages) || pages.length === 0) {
      issues.push({ path, message: `${path} must be a non-empty array` });
      return;
    }
    pages.forEach((page, index) => {
      if (typeof page !== 'number' || Number.isNaN(page)) {
        issues.push({ path: `${path}[${index}]`, message: 'page must be a number' });
      }
    });
  }

  private static checkReferences(references: unknown, issues: FormatValidationIssue[]): void {
    if (!Array.isArray(references) || references.length === 0) {
      issues.push({ path: 'references', message: 'references must be a non-empty array' });
      return;
    }
    references.forEach((item, index) => {
      if (item === null || typeof item !== 'object' || Array.isArray(item)) {
        issues.push({ path: `references[${index}]`, message: 'reference must be an object' });
        return;
      }
      const reference = item as Record<string, unknown>;
      for (const key of ['number', 'text'] as const) {
        if (typeof reference[key] !== 'string' || (reference[key] as string).length === 0) {
          issues.push({
            path: `references[${index}].${key}`,
            message: `${key} must be a non-empty string`,
          });
        }
      }
    });
  }

  private static checkStatistics(statistics: unknown, issues: FormatValidationIssue[]): void {
    if (statistics === null || typeof statistics !== 'object' || Array.isArray(statistics)) {
      issues.push({ path: 'statistics', message: 'statistics object is required' });
      return;
    }
    for (const [key, value] of Object.entries(statistics as Record<string, unknown>)) {
      if (typeof value !== 'number' || Number.isNaN(value)) {
        issues.push({ path: `statistics.${key}`, message: 'statistic must be a number' });
      }
    }
  }

  private static checkRows(rows: unknown, issues: FormatValidationIssue[]): void {
    if (!Array.isArray(rows) || rows.length === 0) {
      issues.push({ path: 'rows', message: 'rows must be a non-empty array' });
      return;
    }
    rows.forEach((row, index) => {
      if (row === null || typeof row !== 'object' || Array.isArray(row)) {
        issues.push({ path: `rows[${index}]`, message: 'row must be an object' });
        return;
      }
      const record = row as Record<string, unknown>;
      if (typeof record.usedInFit !== 'boolean') {
        issues.push({ path: `rows[${index}].usedInFit`, message: 'usedInFit must be boolean' });
      }
      if (typeof record.ref !== 'string' || record.ref.length === 0) {
        issues.push({ path: `rows[${index}].ref`, message: 'ref must be a non-empty string' });
      }
      for (const key of ROW_NUMBERS) {
        if (typeof record[key] !== 'number' || Number.isNaN(record[key])) {
          issues.push({ path: `rows[${index}].${key}`, message: `${key} must be a number` });
        }
      }
      for (const key of OMITTED_ROW_FIELDS) {
        if (key in record) {
          issues.push({
            path: `rows[${index}].${key}`,
            message: `${key} is a calculated column and is not stored`,
          });
        }
      }
    });
  }

  private static requireString(
    record: Record<string, unknown>,
    key: string,
    issues: FormatValidationIssue[],
  ): void {
    if (typeof record[key] !== 'string' || (record[key] as string).length === 0) {
      issues.push({ path: key, message: `${key} must be a non-empty string` });
    }
  }
}
