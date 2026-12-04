import { STANDARD_CONDITIONS } from '../../constants/standard-conditions.constants';
import { EquationValue } from '../../types/equation-value.type';
import { CompoundDecomposition } from './compound-decomposition';
import { LIQUID_PHASE_BOUNDS } from './constants/liquid-phase-bounds.constants';
import { CompoundGasBounds } from './compound-gas-bounds';
import { CompoundLiquidValue } from './compound-liquid-value';
import { CompoundData } from './compound-data';
import { LiquidTemperatureBounds } from './types/bounds/liquid-temperature-bounds.type';
import { CompoundDataCompoundFile } from './types/record/compound-data-compound-file.type';
import { CompoundDataRecord } from './types/record/compound-data-record.type';
import { CompoundDataEquationList } from './types/equation/compound-data-equation-list.type';
import { CompoundDataIndexEntry } from './types/dataset/compound-data-index-entry.type';

/**
 * Liquid-phase temperature bounds for compound-data records with any liquid Cp/μ/λ/ρ.
 */
export class CompoundLiquidBounds {
  /**
   * Liquid-state temperature window at pressure P.
   * Capable when any liquid Cp / μ / λ / ρ exists **and** a real [Tm, Tb(P)] window exists
   * at this P (partial transport OK). Phase window: [Tm, Tb(P)] — equation ranges do not
   * shrink the interval. When Tb(P) ≤ Tm (sublimation, e.g. CO₂ at 1 atm), capable is false.
   */
  static forCompound(
    id: string,
    P_Pa: number = STANDARD_CONDITIONS.PRESSURE_PA,
  ): LiquidTemperatureBounds {
    const loaded = CompoundLiquidBounds.loadRecord(id);
    const { record, meta } = loaded;
    const hasLiquidData = CompoundLiquidValue.hasLiquidData(meta);
    const fullTransport = CompoundLiquidValue.hasTransport(meta);
    const meltingPoint_K = CompoundLiquidBounds.meltingPoint(record);
    const TbNormal = CompoundLiquidBounds.normalBoilingPoint(record);
    const vpBucket = CompoundLiquidBounds.equationBucket(record.equations?.vaporPressure?.liquid)
      ?? CompoundLiquidBounds.equationBucket(record.equations?.vaporPressure?.gas);
    const vpEntry = CompoundGasBounds.pickVaporPressureEquation(vpBucket);

    let boilingPoint_K: number | null = null;
    let boilingPointSource: LiquidTemperatureBounds['boilingPointSource'] = null;
    let message: string | undefined;

    if (vpEntry) {
      const solve = CompoundGasBounds.boilingTemperatureFromVaporPressure(vpEntry, P_Pa);
      if (solve) {
        boilingPoint_K = solve.T_K;
        boilingPointSource = 'vaporPressure';
        if (solve.extrapolated) {
          message =
            'Tb(P) extrapolated beyond the vapour-pressure correlation range.';
        }
      }
    }
    if (boilingPoint_K == null && TbNormal != null) {
      if (Math.abs(P_Pa - STANDARD_CONDITIONS.PRESSURE_PA) <= 1) {
        boilingPoint_K = TbNormal;
        boilingPointSource = 'normalBoilingPoint';
      } else {
        message = [
          message,
          'No vapour-pressure solution at the requested P; normal Tb (≈1 atm) is not used.',
        ]
          .filter(Boolean)
          .join(' ');
      }
    }

    const decompositionTemperature_K = CompoundDecomposition.temperature_K(record);
    const estimatedDecompositionTemperature_K =
      CompoundDecomposition.estimatedTemperature_K(record);

    if (
      hasLiquidData
      && CompoundLiquidBounds.isSublimationPressure(meltingPoint_K, boilingPoint_K)
    ) {
      message = [
        message,
        LIQUID_PHASE_BOUNDS.NO_LIQUID_AT_PRESSURE_MESSAGE
          .replace('{Tb}', boilingPoint_K!.toFixed(2))
          .replace('{Tm}', meltingPoint_K!.toFixed(2)),
        CompoundDecomposition.estimateMessage(estimatedDecompositionTemperature_K),
      ]
        .filter(Boolean)
        .join(' ') || undefined;
      return {
        id: loaded.id,
        cas: loaded.cas,
        name: loaded.name,
        formula: loaded.formula,
        displayFormula: loaded.displayFormula,
        P_Pa,
        capable: false,
        Tmin_K: null,
        Tmax_K: null,
        meltingPoint_K,
        boilingPoint_K,
        boilingPointSource,
        normalBoilingPoint_K: TbNormal,
        decompositionTemperature_K,
        estimatedDecompositionTemperature_K,
        ...(message ? { message } : {}),
      };
    }

    const eqMin = CompoundLiquidBounds.liquidEquationMin(record);
    const eqMax = CompoundLiquidBounds.liquidEquationMax(record);
    const Tmin_K = meltingPoint_K ?? eqMin;
    let Tmax_K = boilingPoint_K ?? eqMax;
    let capable = hasLiquidData;

    if (!hasLiquidData) {
      message = [message, 'Compound has no liquid Cp, μ, λ or ρ equations.']
        .filter(Boolean)
        .join(' ');
    } else if (!fullTransport) {
      message = [
        message,
        'Partial liquid data — missing some of μ, λ, ρ, Cp; available properties are exposed.',
      ]
        .filter(Boolean)
        .join(' ');
    }

    if (
      hasLiquidData
      && meltingPoint_K != null
      && boilingPoint_K != null
      && eqMin != null
      && eqMax != null
      && (eqMin > meltingPoint_K + 1 || eqMax + 1 < boilingPoint_K)
    ) {
      message = [
        message,
        'Some liquid correlations are narrower than [Tm, Tb]; missing properties may be unavailable or extrapolated.',
      ]
        .filter(Boolean)
        .join(' ');
    }

    const tdCap = CompoundDecomposition.applyPhaseCap(
      Tmax_K,
      decompositionTemperature_K,
      Tmin_K,
    );
    Tmax_K = tdCap.Tmax_K;
    message = [
      message,
      tdCap.message,
      CompoundDecomposition.estimateMessage(estimatedDecompositionTemperature_K),
    ]
      .filter(Boolean)
      .join(' ') || undefined;

    if (capable && Tmin_K != null && Tmax_K != null && Tmin_K >= Tmax_K) {
      // Do not rebuild a fake window from equation ceilings when [Tm, Tb] is inverted —
      // that path invented CO₂ liquid at 1 atm as [Tm, Tc].
      if (
        eqMax != null
        && eqMax > Tmin_K
        && (decompositionTemperature_K == null || eqMax <= decompositionTemperature_K)
        && !CompoundLiquidBounds.isSublimationPressure(meltingPoint_K, boilingPoint_K)
      ) {
        Tmax_K = eqMax;
      } else {
        Tmax_K = Tmin_K;
        message = [
          message,
          `Liquid window collapsed to ${Tmin_K.toFixed(2)} K (Tm/Tb/Td unavailable or inverted).`,
        ]
          .filter(Boolean)
          .join(' ');
      }
    }

    return {
      id: loaded.id,
      cas: loaded.cas,
      name: loaded.name,
      formula: loaded.formula,
      displayFormula: loaded.displayFormula,
      P_Pa,
      capable,
      Tmin_K: capable ? Tmin_K : null,
      Tmax_K: capable ? Tmax_K : null,
      meltingPoint_K,
      boilingPoint_K,
      boilingPointSource,
      normalBoilingPoint_K: TbNormal,
      decompositionTemperature_K,
      estimatedDecompositionTemperature_K,
      ...(message ? { message } : {}),
    };
  }

  /**
   * True when Tb(P) is at or below Tm — no stable liquid at this pressure (sublimation).
   */
  private static isSublimationPressure(
    meltingPoint_K: number | null,
    boilingPoint_K: number | null,
  ): boolean {
    if (meltingPoint_K == null || boilingPoint_K == null) return false;
    return boilingPoint_K <= meltingPoint_K + LIQUID_PHASE_BOUNDS.SUBLIMATION_MARGIN_K;
  }

  private static meltingPoint(record: CompoundDataRecord): number | null {
    const rows = record.properties?.meltingPoint;
    if (!rows?.length) return null;
    const value = rows.find((row) => typeof row.value === 'number')?.value;
    return typeof value === 'number' ? value : null;
  }

  private static normalBoilingPoint(record: CompoundDataRecord): number | null {
    const rows = record.properties?.boilingPoint;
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

  private static liquidEquationBuckets(record: CompoundDataRecord): Array<{ def: number; values: EquationValue[] }> {
    return [
      CompoundLiquidBounds.equationBucket(record.equations?.heatCapacity?.liquid),
      CompoundLiquidBounds.equationBucket(record.equations?.viscosity?.liquid),
      CompoundLiquidBounds.equationBucket(record.equations?.thermalConductivity?.liquid),
      CompoundLiquidBounds.equationBucket(record.equations?.density?.liquid),
    ].filter(Boolean) as Array<{ def: number; values: EquationValue[] }>;
  }

  private static liquidEquationMin(record: CompoundDataRecord): number | null {
    const minima: number[] = [];
    for (const bucket of CompoundLiquidBounds.liquidEquationBuckets(record)) {
      for (const row of bucket.values) {
        if (row.min != null && Number.isFinite(row.min)) minima.push(row.min);
      }
    }
    if (!minima.length) return null;
    return Math.min(...minima);
  }

  private static liquidEquationMax(record: CompoundDataRecord): number | null {
    const maxima: number[] = [];
    for (const bucket of CompoundLiquidBounds.liquidEquationBuckets(record)) {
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
