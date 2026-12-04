import { CompoundData } from './compound-data';
import { CompoundDataIndexEntry } from './types/dataset/compound-data-index-entry.type';
import { CompoundDataPropertyValue } from './types/property/compound-data-property-value.type';

/**
 * Room-temperature / published solid density for diffusivity a = λ/(ρ·Cp).
 * Prefer an explicit density scalar; else ρ = M / Vₘ from solid molar volume.
 * Stateless — no DI.
 */
export class CompoundSolidDensity {
  /** Mass density [kg/m³], or undefined when neither density nor solid Vm is published. */
  static kgPerM3(compoundId: string): number | undefined {
    const meta = CompoundSolidDensity.resolveMeta(compoundId);
    if (!meta) return undefined;
    const doc = CompoundData.loadFile(meta.file);
    const record = doc.entries[meta.entry];
    if (!record?.Mr) return undefined;

    const fromDensity = CompoundSolidDensity.firstDensity(record.properties?.density);
    if (fromDensity !== undefined) return fromDensity;

    const vm = CompoundSolidDensity.solidMolarVolume(record.properties?.molarVolume);
    if (vm !== undefined && vm > 0) return record.Mr / vm;
    return undefined;
  }

  private static resolveMeta(id: string): CompoundDataIndexEntry | undefined {
    const index = CompoundData.loadIndex();
    const direct = index.compounds[id];
    if (direct) return direct;
    const viaCas = index.byCas?.[id];
    if (viaCas && index.compounds[viaCas]) return index.compounds[viaCas];
    const viaOther = index.byOtherCas[id];
    if (viaOther && index.compounds[viaOther]) return index.compounds[viaOther];
    return undefined;
  }

  private static firstDensity(rows: CompoundDataPropertyValue[] | undefined): number | undefined {
    if (!rows?.length) return undefined;
    const solid = rows.find((row) => row.phase === 'solid');
    const pick = solid ?? rows.find((row) => row.phase === undefined) ?? rows[0];
    return typeof pick?.value === 'number' && Number.isFinite(pick.value) ? pick.value : undefined;
  }

  private static solidMolarVolume(
    rows: CompoundDataPropertyValue[] | undefined,
  ): number | undefined {
    const solid = rows?.find((row) => row.phase === 'solid');
    return typeof solid?.value === 'number' && Number.isFinite(solid.value) ? solid.value : undefined;
  }
}
