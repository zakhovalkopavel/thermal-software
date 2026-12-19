import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { HeatTreatmentDatasetKind } from '../enums/heat-treatment-dataset-kind.enum';
import { HEAT_TREATMENT_FORMAT_VERSIONS } from '../constants/heat-treatment-format-versions.constants';
import { FormatValidationIssue } from '../types/format-validation-issue.type';
import { FormatValidationResult } from '../types/format-validation-result.type';
import { QuenchCoolingTimeTableFormatCheck } from './quench-cooling-time-table-format-check';
import { QuenchantModelParameterFormatCheck } from './quenchant-model-parameter-format-check';
import { SolutionCompoundFormatCheck } from './solution-compound-format-check';
import { SolutionConductivityModelFormatCheck } from './solution-conductivity-model-format-check';
import { SolutionDensityDatasetFormatCheck } from './solution-density-dataset-format-check';
import { SolutionPropertyCorrelationFormatCheck } from './solution-property-correlation-format-check';
import { SolutionSurfaceTensionModelFormatCheck } from './solution-surface-tension-model-format-check';
import { WaterSaltSolutionFormatCheck } from './water-salt-solution-format-check';

const CONFIDENCE_VALUES = new Set(Object.values(HeatTreatmentConfidence));

/**
 * Structural validation for heat-treatment dataset records.
 * Rejects missing confidence/basis/ref and empty series — never invents values.
 */
export class HeatTreatmentFormatValidator {
  static validate(kind: HeatTreatmentDatasetKind, raw: unknown): FormatValidationResult {
    const issues: FormatValidationIssue[] = [];
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
      return { ok: false, issues: [{ path: '', message: 'record must be a plain object' }] };
    }
    const record = raw as Record<string, unknown>;
    HeatTreatmentFormatValidator.checkFormat(kind, record, issues);
    if (kind === HeatTreatmentDatasetKind.Index) {
      HeatTreatmentFormatValidator.checkIndex(record, issues);
      return { ok: issues.length === 0, issues };
    }
    HeatTreatmentFormatValidator.requireString(record, 'id', issues);
    if (
      kind !== HeatTreatmentDatasetKind.WaterSaltSolution
      && kind !== HeatTreatmentDatasetKind.QuenchantModelParameter
      && kind !== HeatTreatmentDatasetKind.QuenchCoolingTimeTable
      && kind !== HeatTreatmentDatasetKind.SolutionPropertyCorrelation
      && kind !== HeatTreatmentDatasetKind.SolutionCompound
      && kind !== HeatTreatmentDatasetKind.SolutionDensityDataset
    ) {
      HeatTreatmentFormatValidator.requireConfidence(record, issues);
    }
    switch (kind) {
      case HeatTreatmentDatasetKind.QuenchCoolingCurve:
        HeatTreatmentFormatValidator.checkCoolingCurve(record, issues);
        break;
      case HeatTreatmentDatasetKind.QuenchHtcProfile:
        HeatTreatmentFormatValidator.checkHtcProfile(record, issues);
        break;
      case HeatTreatmentDatasetKind.WaterSaltSolution:
        WaterSaltSolutionFormatCheck.check(record, issues);
        break;
      case HeatTreatmentDatasetKind.CctDiagram:
        HeatTreatmentFormatValidator.checkCct(record, issues);
        break;
      case HeatTreatmentDatasetKind.SolutionPhaseEquilibrium:
        HeatTreatmentFormatValidator.checkPhaseEquilibrium(record, issues);
        break;
      case HeatTreatmentDatasetKind.QuenchantModelParameter:
        QuenchantModelParameterFormatCheck.check(record, issues);
        break;
      case HeatTreatmentDatasetKind.QuenchCoolingTimeTable:
        QuenchCoolingTimeTableFormatCheck.check(record, issues);
        break;
      case HeatTreatmentDatasetKind.SolutionPropertyCorrelation:
        SolutionPropertyCorrelationFormatCheck.check(record, issues);
        break;
      case HeatTreatmentDatasetKind.SolutionCompound:
        SolutionCompoundFormatCheck.check(record, issues);
        break;
      case HeatTreatmentDatasetKind.SolutionDensityDataset:
        SolutionDensityDatasetFormatCheck.check(record, issues);
        break;
      case HeatTreatmentDatasetKind.SolutionConductivityModel:
        SolutionConductivityModelFormatCheck.check(record, issues);
        break;
      case HeatTreatmentDatasetKind.SolutionSurfaceTensionModel:
        SolutionSurfaceTensionModelFormatCheck.check(record, issues);
        break;
      default:
        issues.push({ path: 'format.id', message: `unsupported kind ${kind}` });
    }
    return { ok: issues.length === 0, issues };
  }

  private static checkFormat(
    kind: HeatTreatmentDatasetKind,
    record: Record<string, unknown>,
    issues: FormatValidationIssue[],
  ): void {
    const format = record.format;
    if (format === null || typeof format !== 'object' || Array.isArray(format)) {
      issues.push({ path: 'format', message: 'format block is required' });
      return;
    }
    const block = format as Record<string, unknown>;
    if (block.id !== kind) {
      issues.push({ path: 'format.id', message: `expected '${kind}', got '${String(block.id)}'` });
    }
    const expectedVersion = HEAT_TREATMENT_FORMAT_VERSIONS[kind];
    if (block.version !== expectedVersion) {
      issues.push({
        path: 'format.version',
        message: `expected ${expectedVersion}, got ${String(block.version)}`,
      });
    }
  }

  private static checkIndex(
    record: Record<string, unknown>,
    issues: FormatValidationIssue[],
  ): void {
    if (record.kinds === null || typeof record.kinds !== 'object' || Array.isArray(record.kinds)) {
      issues.push({ path: 'kinds', message: 'kinds object is required' });
    }
  }

  private static checkCoolingCurve(
    record: Record<string, unknown>,
    issues: FormatValidationIssue[],
  ): void {
    HeatTreatmentFormatValidator.requireString(record, 'quenchant', issues);
    HeatTreatmentFormatValidator.requireString(record, 'agitation', issues);
    HeatTreatmentFormatValidator.requireString(record, 'ref', issues);
    HeatTreatmentFormatValidator.requireNumber(record, 'bathTemperature', issues);
    HeatTreatmentFormatValidator.requireNumber(record, 'initialTemperature', issues);
    HeatTreatmentFormatValidator.requireProbe(record, issues);
    HeatTreatmentFormatValidator.requireNonEmptyArray(record, 'series', issues);
  }

  private static checkHtcProfile(
    record: Record<string, unknown>,
    issues: FormatValidationIssue[],
  ): void {
    HeatTreatmentFormatValidator.requireString(record, 'quenchant', issues);
    HeatTreatmentFormatValidator.requireString(record, 'conditions', issues);
    HeatTreatmentFormatValidator.requireString(record, 'sourceCurveId', issues);
    HeatTreatmentFormatValidator.requireString(record, 'ref', issues);
    HeatTreatmentFormatValidator.requireNumber(record, 'fitResidual', issues);
    HeatTreatmentFormatValidator.requireNonEmptyArray(record, 'series', issues);
  }

  private static checkCct(
    record: Record<string, unknown>,
    issues: FormatValidationIssue[],
  ): void {
    HeatTreatmentFormatValidator.requireString(record, 'steel', issues);
    HeatTreatmentFormatValidator.requireString(record, 'ref', issues);
    if (record.composition === null || typeof record.composition !== 'object') {
      issues.push({ path: 'composition', message: 'composition object is required' });
    }
    if (record.austenitising === null || typeof record.austenitising !== 'object') {
      issues.push({ path: 'austenitising', message: 'austenitising object is required' });
    }
    HeatTreatmentFormatValidator.requireNonEmptyArray(record, 'phases', issues);
    if (!Array.isArray(record.hardnessLabels)) {
      issues.push({ path: 'hardnessLabels', message: 'hardnessLabels array is required' });
    }
  }

  private static checkPhaseEquilibrium(
    record: Record<string, unknown>,
    issues: FormatValidationIssue[],
  ): void {
    HeatTreatmentFormatValidator.requireString(record, 'solute', issues);
    HeatTreatmentFormatValidator.requireString(record, 'branch', issues);
    HeatTreatmentFormatValidator.requireString(record, 'ref', issues);
    if (record.model !== 'table' && record.model !== 'fitted') {
      issues.push({ path: 'model', message: "model must be 'table' or 'fitted'" });
    }
    HeatTreatmentFormatValidator.requireNonEmptyArray(record, 'series', issues);
    if (record.validRange === null || typeof record.validRange !== 'object') {
      issues.push({ path: 'validRange', message: 'validRange object is required' });
    }
  }

  private static requireConfidence(
    record: Record<string, unknown>,
    issues: FormatValidationIssue[],
  ): void {
    if (!CONFIDENCE_VALUES.has(record.confidence as HeatTreatmentConfidence)) {
      issues.push({
        path: 'confidence',
        message: `confidence must be one of ${[...CONFIDENCE_VALUES].join(', ')}`,
      });
    }
  }

  private static requireBasis(
    record: Record<string, unknown>,
    issues: FormatValidationIssue[],
  ): void {
    const basis = record.basis;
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

  private static requireProbe(
    record: Record<string, unknown>,
    issues: FormatValidationIssue[],
  ): void {
    const probe = record.probe;
    if (probe === null || typeof probe !== 'object' || Array.isArray(probe)) {
      issues.push({ path: 'probe', message: 'probe object is required' });
      return;
    }
    const p = probe as Record<string, unknown>;
    if (typeof p.material !== 'string' || p.material.length === 0) {
      issues.push({ path: 'probe.material', message: 'probe.material is required' });
    }
    for (const key of ['diameter', 'length'] as const) {
      if (typeof p[key] !== 'number' || Number.isNaN(p[key])) {
        issues.push({ path: `probe.${key}`, message: `probe.${key} must be a number` });
      }
    }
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

  private static requireNumber(
    record: Record<string, unknown>,
    key: string,
    issues: FormatValidationIssue[],
  ): void {
    if (typeof record[key] !== 'number' || Number.isNaN(record[key] as number)) {
      issues.push({ path: key, message: `${key} must be a number` });
    }
  }

  private static requireNonEmptyArray(
    record: Record<string, unknown>,
    key: string,
    issues: FormatValidationIssue[],
  ): void {
    if (!Array.isArray(record[key]) || (record[key] as unknown[]).length === 0) {
      issues.push({ path: key, message: `${key} must be a non-empty array` });
    }
  }
}
