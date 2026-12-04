import { CompoundData } from './compound-data';
import { CompoundSolidDensity } from './compound-solid-density';
import { CompoundDataEquationList } from './types/equation/compound-data-equation-list.type';
import { CompoundDataIndexEntry } from './types/dataset/compound-data-index-entry.type';
import { CompoundSolidConductor } from './types/search/compound-solid-conductor.type';

const ELEMENTAL_HILL = /^[A-Z][a-z]?$/;

/**
 * Catalogue of compounds that publish solid-phase thermal conductivity.
 * Stateless — no DI.
 */
export class CompoundSolidConductors {
  private static cache: CompoundSolidConductor[] | undefined;

  /** Every index entry whose equations.thermalConductivity includes `solid`. */
  static list(): CompoundSolidConductor[] {
    CompoundSolidConductors.cache ??= CompoundSolidConductors.build();
    return CompoundSolidConductors.cache;
  }

  /** Test helper: drop cache after index fixtures change. */
  static resetCache(): void {
    CompoundSolidConductors.cache = undefined;
  }

  private static build(): CompoundSolidConductor[] {
    const index = CompoundData.loadIndex();
    const out: CompoundSolidConductor[] = [];
    for (const [id, meta] of Object.entries(index.compounds)) {
      const phases = meta.equations?.thermalConductivity;
      if (!phases?.includes('solid')) continue;
      const formula = meta.displayFormula || meta.hill;
      const hill = meta.hill || formula;
      const compoundId = meta.compoundId ?? id;
      const lambdaRange_K = CompoundSolidConductors.lambdaRangeFromFile(meta.file, meta.entry);
      out.push({
        compoundId,
        name: meta.name ?? formula,
        formula,
        group: meta.group,
        elemental: hill === formula && ELEMENTAL_HILL.test(hill),
        canComputeDiffusivity: CompoundSolidConductors.canComputeDiffusivity(compoundId, meta),
        ...(lambdaRange_K ? { lambdaRange_K } : {}),
      });
    }
    out.sort(
      (a, b) =>
        Number(b.elemental) - Number(a.elemental)
        || a.name.localeCompare(b.name)
        || a.compoundId.localeCompare(b.compoundId),
    );
    return out;
  }

  /** Solid λ is already known; need published ρ and solid Cp (or NASA) for a. */
  private static canComputeDiffusivity(compoundId: string, meta: CompoundDataIndexEntry): boolean {
    const hasCp =
      Boolean(meta.equations?.heatCapacity?.includes('solid'))
      || Boolean(meta.nasa7?.length)
      || Boolean(meta.nasa9?.length);
    if (!hasCp) return false;
    const density = CompoundSolidDensity.kgPerM3(compoundId);
    return density !== undefined && density > 0;
  }

  private static lambdaRangeFromFile(
    relativePath: string,
    entryKey: string,
  ): { min: number; max: number } | undefined {
    const doc = CompoundData.loadFile(relativePath);
    const record = doc.entries[entryKey];
    const list = record?.equations?.thermalConductivity?.solid as CompoundDataEquationList | undefined;
    if (!list?.values?.length) return undefined;
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (const row of list.values) {
      if (typeof row.min === 'number' && Number.isFinite(row.min)) min = Math.min(min, row.min);
      if (typeof row.max === 'number' && Number.isFinite(row.max)) max = Math.max(max, row.max);
    }
    if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) return undefined;
    return { min, max };
  }
}
