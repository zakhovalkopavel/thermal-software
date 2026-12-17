import { HEAT_TREATMENT_FORMAT_VERSIONS } from '../constants/heat-treatment-format-versions.constants';
import { HeatTreatmentDatasetKind } from '../enums/heat-treatment-dataset-kind.enum';
import { FormatValidationIssue } from '../types/format-validation-issue.type';
import { SolutionPropertyCorrelationFormatCheck } from './solution-property-correlation-format-check';

/**
 * Validates one compound file: a solute and its correlation rows.
 */
export class SolutionCompoundFormatCheck {
  static check(record: Record<string, unknown>, issues: FormatValidationIssue[]): void {
    SolutionCompoundFormatCheck.requireText(record, 'solute', issues);
    SolutionCompoundFormatCheck.requireText(record, 'source', issues);
    if (!Array.isArray(record.correlations) || record.correlations.length === 0) {
      issues.push({ path: 'correlations', message: 'correlations must be a non-empty array' });
      return;
    }
    record.correlations.forEach((row, index) => {
      SolutionCompoundFormatCheck.checkRow(row, index, issues);
    });
  }

  private static checkRow(
    row: unknown,
    index: number,
    issues: FormatValidationIssue[],
  ): void {
    const prefix = `correlations[${index}]`;
    if (row === null || typeof row !== 'object' || Array.isArray(row)) {
      issues.push({ path: prefix, message: 'correlation must be an object' });
      return;
    }
    const record = row as Record<string, unknown>;
    SolutionCompoundFormatCheck.checkNestedFormat(record, prefix, issues);
    SolutionCompoundFormatCheck.requireText(record, 'id', issues, prefix);
    const nested: FormatValidationIssue[] = [];
    SolutionPropertyCorrelationFormatCheck.check(record, nested);
    for (const issue of nested) {
      issues.push({ path: `${prefix}.${issue.path}`, message: issue.message });
    }
  }

  private static checkNestedFormat(
    record: Record<string, unknown>,
    prefix: string,
    issues: FormatValidationIssue[],
  ): void {
    const format = record.format;
    if (format === null || typeof format !== 'object' || Array.isArray(format)) {
      issues.push({ path: `${prefix}.format`, message: 'format block is required' });
      return;
    }
    const block = format as Record<string, unknown>;
    const kind = HeatTreatmentDatasetKind.SolutionPropertyCorrelation;
    if (block.id !== kind) {
      issues.push({ path: `${prefix}.format.id`, message: `expected '${kind}'` });
    }
    const version = HEAT_TREATMENT_FORMAT_VERSIONS[kind];
    if (block.version !== version) {
      issues.push({
        path: `${prefix}.format.version`,
        message: `expected ${version}`,
      });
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
}
