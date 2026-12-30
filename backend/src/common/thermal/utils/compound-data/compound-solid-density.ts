import { STANDARD_CONDITIONS } from '../../constants/standard-conditions.constants';
import { CompoundData } from './compound-data';
import { CompoundDataIndexEntry } from './types/dataset/compound-data-index-entry.type';
import { CompoundDataPropertyValue } from './types/property/compound-data-property-value.type';
import { CompoundDataRecord } from './types/record/compound-data-record.type';

/**
 * Room-temperature / published solid density for diffusivity a = λ/(ρ·Cp).
 * Only values that describe the solid are used; see `ofRecord` for the source order.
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

    return CompoundSolidDensity.ofRecord(record);
  }

  /**
   * Solid density of a record [kg/m³], first available of: a row tagged solid; a handbook row when
   * the compound is solid at 298.15 K; M / Vₘ of the solid; a PubChem row under the same condition
   * (last — it can be a bulk density). Liquid and gas rows are never used.
   */
  static ofRecord(record: CompoundDataRecord): number | undefined {
    const rows = record.properties?.density ?? [];
    const tagged = CompoundSolidDensity.positive(rows.find((row) => row.phase === 'solid'));
    if (tagged !== undefined) return tagged;

    const untagged = CompoundSolidDensity.isSolidAtReference(record)
      ? rows.filter((row) => row.phase === undefined)
      : [];
    const handbook = CompoundSolidDensity.positive(
      untagged.find((row) => CompoundSolidDensity.isHandbook(row)),
    );
    if (handbook !== undefined) return handbook;

    const vm = CompoundSolidDensity.solidMolarVolume(record.properties?.molarVolume);
    if (vm !== undefined && vm > 0 && record.Mr) return record.Mr / vm;
    return CompoundSolidDensity.positive(untagged[0]);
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

  /**
   * Density row without a phase: a room-temperature value, so it describes the solid only when the
   * compound is solid at 298.15 K (Tm above it, or Tm unknown and a solid molar volume published).
   */
  private static isSolidAtReference(record: CompoundDataRecord): boolean {
    const Tm = record.properties?.meltingPoint?.[0]?.value;
    if (typeof Tm === 'number') {
      return Tm > STANDARD_CONDITIONS.THERMOCHEMICAL_REFERENCE_TEMPERATURE_K;
    }
    return CompoundSolidDensity.solidMolarVolume(record.properties?.molarVolume) !== undefined;
  }

  private static positive(row: CompoundDataPropertyValue | undefined): number | undefined {
    return typeof row?.value === 'number' && Number.isFinite(row.value) && row.value > 0
      ? row.value
      : undefined;
  }

  /** CRC constants rows are `[RefKey, row, source]`; PubChem rows carry a plain string reference. */
  private static isHandbook(row: CompoundDataPropertyValue): boolean {
    return Array.isArray(row.ref);
  }

  private static solidMolarVolume(
    rows: CompoundDataPropertyValue[] | undefined,
  ): number | undefined {
    const solid = rows?.find((row) => row.phase === 'solid');
    return typeof solid?.value === 'number' && Number.isFinite(solid.value) ? solid.value : undefined;
  }
}
