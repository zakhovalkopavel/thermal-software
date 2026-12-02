import { EquationValue } from '../../types/equation-value.type';
import { CompoundDecomposition } from './compound-decomposition';
import { CompoundSolidData } from './compound-solid-data';
import { SolidTemperatureBounds } from './types/bounds/solid-temperature-bounds.type';
import { CompoundDataCompoundFile } from './types/record/compound-data-compound-file.type';
import { CompoundDataRecord } from './types/record/compound-data-record.type';
import { CompoundDataEquationList } from './types/equation/compound-data-equation-list.type';
import { CompoundDataIndexEntry } from './types/dataset/compound-data-index-entry.type';
import { CompoundData } from './compound-data';

/**
 * Solid-phase temperature bounds for compound-data records with solid Cp.
 */
export class CompoundSolidBounds {
  /**
   * Solid-state temperature window.
   * Phase window: […, Tm] — Tmin from solid Cp floors; Tmax is Tm (equation ceilings do not cap it).
   */
  static forCompound(id: string): SolidTemperatureBounds {
    const loaded = CompoundSolidBounds.loadRecord(id);
    const { record, meta } = loaded;
    const capable = CompoundSolidBounds.isCapable(meta);
    const meltingPoint_K = CompoundSolidBounds.meltingPoint(record);
    const eqMin = CompoundSolidBounds.solidEquationMin(record);
    const eqMax = CompoundSolidBounds.solidEquationMax(record);
    const Tmin_K = eqMin;
    const Tmax_K: number | null = meltingPoint_K ?? eqMax;

    let message: string | undefined;
    if (!capable) {
      message = 'Compound has no solid heat capacity (equation or condensed NASA keys).';
    }
    if (
      capable
      && meltingPoint_K != null
      && eqMax != null
      && eqMax + 1 < meltingPoint_K
    ) {
      message = [
        message,
        'Some solid Cp correlations end below Tm; properties may be unavailable or extrapolated near melting.',
      ]
        .filter(Boolean)
        .join(' ');
    }
    const decompositionTemperature_K = CompoundDecomposition.temperature_K(record);
    const estimatedDecompositionTemperature_K =
      CompoundDecomposition.estimatedTemperature_K(record);
    const TmaxBeforeTd = Tmax_K;
    const cappedTmax = CompoundDecomposition.capTmax(Tmax_K, decompositionTemperature_K);
    message = [
      message,
      CompoundDecomposition.capMessage(TmaxBeforeTd, decompositionTemperature_K),
      CompoundDecomposition.estimateMessage(estimatedDecompositionTemperature_K),
    ]
      .filter(Boolean)
      .join(' ') || undefined;
    const TmaxFinal = cappedTmax;

    if (capable && Tmin_K != null && TmaxFinal != null && Tmin_K >= TmaxFinal) {
      message = [
        message,
        `Solid Tmin (${Tmin_K.toFixed(2)} K) is at or above Tmax (${TmaxFinal.toFixed(2)} K).`,
      ]
        .filter(Boolean)
        .join(' ');
    }

    return {
      id: loaded.id,
      cas: loaded.cas,
      name: loaded.name,
      formula: loaded.formula,
      displayFormula: loaded.displayFormula,
      capable,
      Tmin_K: capable ? Tmin_K : null,
      Tmax_K: capable ? TmaxFinal : null,
      meltingPoint_K,
      decompositionTemperature_K,
      estimatedDecompositionTemperature_K,
      ...(message ? { message } : {}),
    };
  }

  /** True when solid Cp equations or condensed NASA keys exist. */
  static isCapable(meta: CompoundDataIndexEntry): boolean {
    const hasSolidCp = (meta.equations?.heatCapacity ?? []).includes('solid');
    const { nasa7Key, nasa9Key } = CompoundSolidData.nasaKeys(meta);
    return hasSolidCp || Boolean(nasa7Key) || Boolean(nasa9Key);
  }

  private static meltingPoint(record: CompoundDataRecord): number | null {
    const rows = record.properties?.meltingPoint;
    if (!rows?.length) return null;
    const value = rows.find((row) => typeof row.value === 'number')?.value;
    return typeof value === 'number' ? value : null;
  }

  private static equationBucket(
    list: CompoundDataEquationList | undefined,
  ): { def: number; values: EquationValue[] } | undefined {
    if (!list?.values.length) return undefined;
    return {
      def: list.def ?? 0,
      values: list.values.map((row) => CompoundData.toEquationValue(row)),
    };
  }

  /** Cp only — optional solid λ must not shrink the thermo window. */
  private static solidEquationBuckets(
    record: CompoundDataRecord,
  ): Array<{ def: number; values: EquationValue[] }> {
    return [
      CompoundSolidBounds.equationBucket(record.equations?.heatCapacity?.solid),
    ].filter(Boolean) as Array<{ def: number; values: EquationValue[] }>;
  }

  private static solidEquationMin(record: CompoundDataRecord): number | null {
    const minima: number[] = [];
    for (const bucket of CompoundSolidBounds.solidEquationBuckets(record)) {
      for (const row of bucket.values) {
        if (row.min != null && Number.isFinite(row.min)) minima.push(row.min);
      }
    }
    if (!minima.length) return null;
    return Math.min(...minima);
  }

  private static solidEquationMax(record: CompoundDataRecord): number | null {
    const maxima: number[] = [];
    for (const bucket of CompoundSolidBounds.solidEquationBuckets(record)) {
      for (const row of bucket.values) {
        if (row.max != null && Number.isFinite(row.max)) maxima.push(row.max);
      }
    }
    if (!maxima.length) return null;
    return Math.max(...maxima);
  }

  private static loadRecord(id: string): {
    id: string;
    cas: string | null;
    name: string;
    formula: string;
    displayFormula: string;
    record: CompoundDataRecord;
    meta: CompoundDataIndexEntry;
    doc: CompoundDataCompoundFile;
  } {
    const index = CompoundData.loadIndex();
    const lookupId =
      (index.compounds[id] ? id : undefined)
      ?? index.byCas?.[id]
      ?? index.byOtherCas[id];
    const meta = lookupId ? index.compounds[lookupId] : undefined;
    if (!meta || !lookupId) throw new Error(`Unknown compound id: ${id}`);
    const doc = CompoundData.loadFile(meta.file);
    const record = doc.entries[meta.entry];
    if (!record) throw new Error(`Compound file ${meta.file} has no entry "${meta.entry}"`);
    return {
      id: lookupId,
      cas: meta.cas ?? null,
      name: meta.name ?? record.name ?? doc.displayFormula,
      formula: meta.hill,
      displayFormula: meta.displayFormula,
      record,
      meta,
      doc,
    };
  }
}
