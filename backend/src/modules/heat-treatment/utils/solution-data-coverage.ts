import { SolutionDataModel } from '../types/solution-data-model.type';
import { SolutionDataSoluteBlock } from '../types/solution-data-solute-block.type';
import { SolutionDataSpeciesRow } from '../types/solution-data-species-row.type';
import { SolutionDataTableGroup } from '../types/solution-data-table-group.type';
import { SolutionDataStore } from './solution-data-store';

/**
 * Coverage helpers for solution-data models that store salts/tables/systems
 * at the model root instead of (or in addition to) `solutes`.
 */
export class SolutionDataCoverage {
  /** Model ids that have usable coefficients for this solute + property. */
  static coveringModels(solute: string, property: string, ranked: readonly string[]): string[] {
    const linked = new Set(SolutionDataStore.linkedModelIds(solute, property));
    const out: string[] = [];
    for (const modelId of ranked) {
      if (SolutionDataCoverage.covers(solute, property, modelId)) out.push(modelId);
      else if (linked.has(modelId) && SolutionDataStore.loadModelFile(property, modelId)) {
        // Linked but coefficients live only on the model root — re-check cover.
        if (SolutionDataCoverage.covers(solute, property, modelId)) out.push(modelId);
      }
    }
    for (const modelId of linked) {
      if (!out.includes(modelId) && SolutionDataCoverage.covers(solute, property, modelId)) {
        out.push(modelId);
      }
    }
    return out;
  }

  /** True when the model has coefficients usable for this solute. */
  static covers(solute: string, property: string, modelId: string): boolean {
    if (SolutionDataStore.soluteBlock(solute, property, modelId)?.coefficients) return true;
    if (SolutionDataStore.correlation(solute, property, modelId)) return true;
    const model = SolutionDataStore.modelForLink(solute, property, modelId)
      ?? SolutionDataStore.loadModelFile(property, modelId);
    if (!model) return false;
    if (SolutionDataCoverage.saltRow(model, solute)) return true;
    if (SolutionDataCoverage.systemRow(model, solute)) return true;
    if (SolutionDataCoverage.tableGroups(model, solute).length > 0) return true;
    return false;
  }

  static saltRow(
    model: SolutionDataModel,
    solute: string,
  ): SolutionDataSpeciesRow | undefined {
    return (model.salts ?? []).find((row) => row.formula === solute);
  }

  static systemRow(
    model: SolutionDataModel,
    solute: string,
  ): SolutionDataSpeciesRow | undefined {
    return (model.systems ?? []).find((row) => row.formula === solute);
  }

  static tableGroups(
    model: SolutionDataModel,
    solute: string,
  ): SolutionDataTableGroup[] {
    const out: SolutionDataTableGroup[] = [];
    for (const table of model.tables ?? []) {
      for (const group of table.groups ?? []) {
        if (group.formula === solute) out.push(group);
      }
    }
    return out;
  }

  static matchingTableGroup(
    model: SolutionDataModel,
    solute: string,
    massPercent: number,
    temperatureC: number,
  ): SolutionDataTableGroup | undefined {
    return SolutionDataCoverage.tableGroups(model, solute).find((group) => {
      const { massPercentFrom: cMin, massPercentTo: cMax, celsiusFrom: tMin, celsiusTo: tMax } = group;
      if (typeof cMin === 'number' && massPercent < cMin) return false;
      if (typeof cMax === 'number' && massPercent > cMax) return false;
      if (typeof tMin === 'number' && temperatureC < tMin) return false;
      if (typeof tMax === 'number' && temperatureC > tMax) return false;
      return true;
    });
  }

  static coefficientsBlock(
    solute: string,
    property: string,
    modelId: string,
  ): SolutionDataSoluteBlock | undefined {
    return SolutionDataStore.soluteBlock(solute, property, modelId);
  }
}
