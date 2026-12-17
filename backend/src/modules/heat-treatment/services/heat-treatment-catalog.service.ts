import { Injectable } from '@nestjs/common';
import { HeatTreatmentDatasetKind } from '../enums/heat-treatment-dataset-kind.enum';
import { HeatTreatmentCatalogEntryDto } from '../dto/heat-treatment-catalog-entry.dto';
import { HeatTreatmentCatalogSummaryDto } from '../dto/heat-treatment-catalog-summary.dto';
import { HeatTreatmentDataset } from '../utils/heat-treatment-dataset';
import { HeatTreatmentFormatValidator } from '../utils/heat-treatment-format-validator';

const RECORD_KINDS: HeatTreatmentDatasetKind[] = [
  HeatTreatmentDatasetKind.QuenchCoolingCurve,
  HeatTreatmentDatasetKind.QuenchHtcProfile,
  HeatTreatmentDatasetKind.WaterSaltSolution,
  HeatTreatmentDatasetKind.CctDiagram,
  HeatTreatmentDatasetKind.SolutionPhaseEquilibrium,
  HeatTreatmentDatasetKind.QuenchantModelParameter,
  HeatTreatmentDatasetKind.QuenchCoolingTimeTable,
  HeatTreatmentDatasetKind.SolutionCompound,
  HeatTreatmentDatasetKind.SolutionConductivityModel,
  HeatTreatmentDatasetKind.SolutionSurfaceTensionModel,
];

/**
 * Lists promoted heat-treatment datasets from the empty-until-wired index.
 * Does not invent records; missing kinds yield empty lists.
 */
@Injectable()
export class HeatTreatmentCatalogService {
  listAll(): HeatTreatmentCatalogSummaryDto {
    const entries: HeatTreatmentCatalogEntryDto[] = [];
    const index = HeatTreatmentDataset.loadIndex();
    const indexCheck = HeatTreatmentFormatValidator.validate(
      HeatTreatmentDatasetKind.Index,
      index,
    );
    if (!indexCheck.ok) {
      throw new Error(
        `heat-treatment index invalid: ${indexCheck.issues.map((i) => i.message).join('; ')}`,
      );
    }
    for (const kind of RECORD_KINDS) {
      const bucket = index.kinds[kind];
      if (!bucket) continue;
      for (const [id, meta] of Object.entries(bucket.entries)) {
        entries.push({ id, kind, label: meta.label, path: meta.path });
      }
    }
    return { entries, total: entries.length };
  }

  listByKind(kind: HeatTreatmentDatasetKind): HeatTreatmentCatalogEntryDto[] {
    return this.listAll().entries.filter((e) => e.kind === kind);
  }

  /**
   * Load and validate one record. Returns undefined when the id is absent.
   * Throws when a listed file fails format validation — never returns bad data.
   */
  getValidatedRecord(kind: HeatTreatmentDatasetKind, id: string): unknown | undefined {
    const record = HeatTreatmentDataset.loadRecord(kind, id);
    if (record === undefined) return undefined;
    const check = HeatTreatmentFormatValidator.validate(kind, record);
    if (!check.ok) {
      throw new Error(
        `heat-treatment ${kind}/${id} invalid: ${check.issues.map((i) => i.message).join('; ')}`,
      );
    }
    return record;
  }
}
