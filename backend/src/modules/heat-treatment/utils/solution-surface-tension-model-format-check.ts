import { FormatValidationIssue } from '../types/format-validation-issue.type';

/**
 * Validates one ``solution-surface-tension-model`` file.
 * Coefficient files and checkpoint files do not share a record.
 */
export class SolutionSurfaceTensionModelFormatCheck {
  static check(record: Record<string, unknown>, issues: FormatValidationIssue[]): void {
    SolutionSurfaceTensionModelFormatCheck.requireText(record, 'id', issues);
    SolutionSurfaceTensionModelFormatCheck.checkBasis(record.basis, 'basis', issues);
    SolutionSurfaceTensionModelFormatCheck.checkUnits(record.units, issues);
    SolutionSurfaceTensionModelFormatCheck.checkProperties(record.properties, issues);
    SolutionSurfaceTensionModelFormatCheck.checkNotes(record.notes, issues);
    if (record.content === 'coefficients') {
      SolutionSurfaceTensionModelFormatCheck.checkCoefficients(record, issues);
      return;
    }
    if (record.content === 'checkpoints') {
      if (!Array.isArray(record.tables) || record.tables.length === 0) {
        issues.push({ path: 'tables', message: 'a checkpoint file needs tables' });
      }
      return;
    }
    issues.push({
      path: 'content',
      message: "content must be 'coefficients' or 'checkpoints'",
    });
  }

  private static checkCoefficients(
    record: Record<string, unknown>,
    issues: FormatValidationIssue[],
  ): void {
    SolutionSurfaceTensionModelFormatCheck.checkEquations(record.equations, issues);
    if (!Array.isArray(record.salts) || record.salts.length === 0) {
      issues.push({ path: 'salts', message: 'a coefficient file needs salts' });
      return;
    }
    record.salts.forEach((row, index) => {
      if (row === null || typeof row !== 'object' || Array.isArray(row)) {
        issues.push({ path: `salts[${index}]`, message: 'row must be an object' });
        return;
      }
      const salt = row as Record<string, unknown>;
      SolutionSurfaceTensionModelFormatCheck.requireText(salt, 'formula', issues, `salts[${index}]`);
      SolutionSurfaceTensionModelFormatCheck.requireNumber(
        salt, 'temperatureK', issues, `salts[${index}]`,
      );
      SolutionSurfaceTensionModelFormatCheck.requireNumber(
        salt, 'gammaInfinity', issues, `salts[${index}]`,
      );
      SolutionSurfaceTensionModelFormatCheck.requireNumber(salt, 'k', issues, `salts[${index}]`);
    });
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
      const equation = row as Record<string, unknown>;
      SolutionSurfaceTensionModelFormatCheck.requireText(
        equation, 'id', issues, `equations[${index}]`,
      );
      SolutionSurfaceTensionModelFormatCheck.requireText(
        equation, 'text', issues, `equations[${index}]`,
      );
    });
  }

  private static checkProperties(value: unknown, issues: FormatValidationIssue[]): void {
    if (!Array.isArray(value) || value.length === 0
      || value.some((item) => typeof item !== 'string' || item.length === 0)) {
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
