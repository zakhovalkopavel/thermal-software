import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { FormatValidationIssue } from '../types/format-validation-issue.type';
import { SolutionConductivityCheckpointFormatCheck } from './solution-conductivity-checkpoint-format-check';
import { SolutionConductivityMeasurementFormatCheck } from './solution-conductivity-measurement-format-check';

const COEFFICIENT_TABLES = ['ions', 'salts', 'systems', 'conductivityPairs'] as const;

const FORBIDDEN = ['calculated', 'calculatedColumns', 'densityCalcKgM3'] as const;

/**
 * Validates one ``solution-conductivity-model`` file.
 * Coefficient files and measurement files do not share a record.
 */
export class SolutionConductivityModelFormatCheck {
  static check(record: Record<string, unknown>, issues: FormatValidationIssue[]): void {
    for (const key of FORBIDDEN) {
      if (key in record) {
        issues.push({ path: key, message: `${key} is a calculated field and is not stored` });
      }
    }
    SolutionConductivityModelFormatCheck.requireText(record, 'id', issues);
    SolutionConductivityModelFormatCheck.checkBasis(record.basis, 'basis', issues);
    SolutionConductivityModelFormatCheck.checkUnits(record.units, issues);
    SolutionConductivityModelFormatCheck.checkProperties(record.properties, issues);
    SolutionConductivityModelFormatCheck.checkNotes(record.notes, issues);
    if (record.content === 'coefficients') {
      SolutionConductivityModelFormatCheck.checkCoefficients(record, issues);
      return;
    }
    if (record.content === 'measurements') {
      SolutionConductivityMeasurementFormatCheck.check(record, issues);
      return;
    }
    if (record.content === 'checkpoints') {
      SolutionConductivityCheckpointFormatCheck.check(record, issues);
      return;
    }
    issues.push({
      path: 'content',
      message: "content must be 'coefficients', 'measurements', or 'checkpoints'",
    });
  }

  private static checkCoefficients(
    record: Record<string, unknown>,
    issues: FormatValidationIssue[],
  ): void {
    if ('measurements' in record) {
      issues.push({ path: 'measurements', message: 'a coefficient file has no measurement rows' });
    }
    SolutionConductivityModelFormatCheck.checkEquations(record.equations, issues);
    SolutionConductivityModelFormatCheck.checkRanges(record.ranges, issues);
    const present = COEFFICIENT_TABLES.filter((key) => Array.isArray(record[key]) && record[key].length > 0);
    if (present.length === 0) {
      issues.push({ path: 'ions', message: 'a coefficient file needs ions, salts, systems, or pairs' });
    }
    for (const key of COEFFICIENT_TABLES) {
      SolutionConductivityModelFormatCheck.checkTable(record[key], key, issues);
    }
    if ('speciation' in record) {
      SolutionConductivityModelFormatCheck.checkSpeciation(record.speciation, issues);
    }
  }

  private static checkTable(value: unknown, key: string, issues: FormatValidationIssue[]): void {
    if (value === undefined) return;
    if (!Array.isArray(value)) {
      issues.push({ path: key, message: `${key} must be an array` });
      return;
    }
    value.forEach((row, index) => {
      if (row === null || typeof row !== 'object' || Array.isArray(row)) {
        issues.push({ path: `${key}[${index}]`, message: 'row must be an object' });
        return;
      }
      const record = row as Record<string, unknown>;
      if (key === 'conductivityPairs') {
        SolutionConductivityModelFormatCheck.requireText(record, 'i', issues, `${key}[${index}]`);
        SolutionConductivityModelFormatCheck.requireText(record, 'j', issues, `${key}[${index}]`);
        const hasBeta = Object.entries(record).some(
          ([name, item]) => name.startsWith('beta') && typeof item === 'number',
        );
        if (!hasBeta) {
          issues.push({ path: `${key}[${index}]`, message: 'pair needs a beta coefficient' });
        }
        return;
      }
      if (key === 'ions') {
        SolutionConductivityModelFormatCheck.requireText(record, 'species', issues, `${key}[${index}]`);
        const hasCoefficient = typeof record.a === 'number' || typeof record.alpha1 === 'number';
        if (!hasCoefficient) {
          issues.push({ path: `${key}[${index}]`, message: 'ion needs a or alpha1' });
        }
        return;
      }
      SolutionConductivityModelFormatCheck.requireText(record, 'formula', issues, `${key}[${index}]`);
      if (key === 'salts' && 'aTimes1e7' in record) {
        issues.push({
          path: `${key}[${index}].aTimes1e7`,
          message: 'store a as the formula coefficient, not the printed ×10^7 integer',
        });
      }
      if (key === 'systems' && 'aTimes1e5' in record) {
        issues.push({
          path: `${key}[${index}].aTimes1e5`,
          message: 'store a as the formula coefficient, not the printed ×10^5 integer',
        });
      }
      const numberKey = 'a';
      SolutionConductivityModelFormatCheck.requireNumber(record, numberKey, issues, `${key}[${index}]`);
    });
  }

  private static checkSpeciation(value: unknown, issues: FormatValidationIssue[]): void {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      issues.push({ path: 'speciation', message: 'speciation must be an object' });
      return;
    }
    const record = value as Record<string, unknown>;
    if (record.confidence !== HeatTreatmentConfidence.Fitted) {
      issues.push({ path: 'speciation.confidence', message: "speciation confidence must be 'fitted'" });
    }
    if (record.closed !== false) {
      issues.push({ path: 'speciation.closed', message: 'speciation.closed must be false' });
    }
    SolutionConductivityModelFormatCheck.checkBasis(record.basis, 'speciation.basis', issues);
    for (const key of ['standardStates', 'interactions'] as const) {
      if (!Array.isArray(record[key]) || record[key].length === 0) {
        issues.push({ path: `speciation.${key}`, message: `${key} must be a non-empty array` });
      }
    }
  }

  private static checkEquations(value: unknown, issues: FormatValidationIssue[]): void {
    if (!Array.isArray(value) || value.length === 0) {
      issues.push({ path: 'equations', message: 'equations must be a non-empty array' });
      return;
    }
    value.forEach((row, index) => {
      if (row === null || typeof row !== 'object' || Array.isArray(row)) {
        issues.push({ path: `equations[${index}]`, message: 'equation must be an object' });
        return;
      }
      const record = row as Record<string, unknown>;
      SolutionConductivityModelFormatCheck.requireText(record, 'id', issues, `equations[${index}]`);
      SolutionConductivityModelFormatCheck.requireText(record, 'text', issues, `equations[${index}]`);
    });
  }

  private static checkRanges(value: unknown, issues: FormatValidationIssue[]): void {
    if (!Array.isArray(value) || value.length === 0) {
      issues.push({ path: 'ranges', message: 'ranges must be a non-empty array' });
      return;
    }
    value.forEach((row, index) => {
      if (row === null || typeof row !== 'object' || Array.isArray(row)) {
        issues.push({ path: `ranges[${index}]`, message: 'range must be an object' });
        return;
      }
      const record = row as Record<string, unknown>;
      SolutionConductivityModelFormatCheck.requireText(record, 'formula', issues, `ranges[${index}]`);
      const numeric = Object.values(record).some((item) => typeof item === 'number');
      if (!numeric) {
        issues.push({ path: `ranges[${index}]`, message: 'range needs a numeric bound' });
      }
    });
  }

  private static checkProperties(value: unknown, issues: FormatValidationIssue[]): void {
    if (!Array.isArray(value) || value.length === 0 || value.some((item) => typeof item !== 'string' || item.length === 0)) {
      issues.push({ path: 'properties', message: 'properties must be a non-empty string array' });
    }
  }

  private static checkNotes(value: unknown, issues: FormatValidationIssue[]): void {
    if (value === undefined) return;
    if (!Array.isArray(value) || value.some((item) => typeof item !== 'string' || item.length === 0)) {
      issues.push({ path: 'notes', message: 'notes must be an array of non-empty strings' });
    }
  }

  private static checkBasis(value: unknown, path: string, issues: FormatValidationIssue[]): void {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      issues.push({ path, message: 'basis object is required' });
      return;
    }
    const basis = value as Record<string, unknown>;
    if (typeof basis.ref !== 'string' || basis.ref.length === 0) {
      issues.push({ path: `${path}.ref`, message: 'basis.ref is required' });
    }
  }

  private static checkUnits(value: unknown, issues: FormatValidationIssue[]): void {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      issues.push({ path: 'units', message: 'units object is required' });
      return;
    }
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) {
      issues.push({ path: 'units', message: 'units must list at least one key' });
    }
    for (const [key, unit] of entries) {
      if (typeof unit !== 'string' || unit.length === 0) {
        issues.push({ path: `units.${key}`, message: 'unit must be a non-empty string' });
      }
    }
  }

  private static requireText(
    record: Record<string, unknown>,
    key: string,
    issues: FormatValidationIssue[],
    prefix = '',
  ): void {
    const path = prefix.length === 0 ? key : `${prefix}.${key}`;
    if (typeof record[key] !== 'string' || (record[key] as string).length === 0) {
      issues.push({ path, message: `${key} must be a non-empty string` });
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
