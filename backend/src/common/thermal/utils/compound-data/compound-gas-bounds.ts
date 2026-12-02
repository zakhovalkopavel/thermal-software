import { STANDARD_CONDITIONS } from '../../constants/standard-conditions.constants';
import { EquationValue } from '../../types/equation-value.type';
import { GAS_COMPOUND_BINDING } from '../../compound/gas/gas-compound-binding';
import { Common } from '../common';
import { EquationValidity } from '../equation-validity';
import { BOILING_TEMPERATURE } from './constants/boiling-temperature.constants';
import { CompoundDecomposition } from './compound-decomposition';
import { CompoundText } from './compound-text';
import { BoilingTemperatureSolve } from './types/bounds/boiling-temperature-solve.type';
import { GasTemperatureBounds } from './types/bounds/gas-temperature-bounds.type';
import { CompoundDataCompoundFile } from './types/record/compound-data-compound-file.type';
import { CompoundDataRecord } from './types/record/compound-data-record.type';
import { CompoundData } from './compound-data';
import { CompoundDataEquationList } from './types/equation/compound-data-equation-list.type';
import { CompoundDataIndexEntry } from './types/dataset/compound-data-index-entry.type';

/**
 * Gas-phase temperature bounds and boiling temperature at pressure for compound-data records.
 */
export class CompoundGasBounds {
  /**
   * Gas-state temperature window for a compound at pressure P.
   * Phase window: [Tb(P), …] — Tmax is the widest gas correlation ceiling (not the overlap).
   * `capable` when any gas Cp/NASA/μ/λ exists (partial OK — expose what is published).
   */
  static forCompound(
    id: string,
    P_Pa: number = STANDARD_CONDITIONS.PRESSURE_PA,
  ): GasTemperatureBounds {
    const loaded = CompoundGasBounds.loadRecord(id);
    const { record, meta } = loaded;
    const capable = CompoundGasBounds.hasGasData(meta);
    const fullTransport = CompoundGasBounds.hasGasTransport(meta);
    const TbNormal = CompoundGasBounds.normalBoilingPoint(record);
    const vpBucket = CompoundGasBounds.equationBucket(record.equations?.vaporPressure?.liquid)
      ?? CompoundGasBounds.equationBucket(record.equations?.vaporPressure?.gas);
    const vpEntry = CompoundGasBounds.pickVaporPressureEquation(vpBucket);
    let boilingPoint_K: number | null = null;
    let boilingPointSource: GasTemperatureBounds['boilingPointSource'] = null;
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
      // Normal Tb is only valid near 1 atm — never substitute it at another pressure.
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

    let Tmin_K = boilingPoint_K ?? CompoundGasBounds.gasEquationFloor(record);
    const overlapMax = CompoundGasBounds.gasEquationMax(record);
    let Tmax_K = CompoundGasBounds.gasEquationCeiling(record) ?? overlapMax;

    if (!capable) {
      message = [message, 'Compound has no gas Cp, μ or λ equations (and no NASA keys).']
        .filter(Boolean)
        .join(' ');
    } else if (!fullTransport) {
      message = [
        message,
        'Partial gas data — missing some of μ, λ, Cp/NASA; available properties are exposed.',
      ]
        .filter(Boolean)
        .join(' ');
    }

    if (
      capable
      && Tmin_K != null
      && overlapMax != null
      && Tmax_K != null
      && overlapMax + 1 < Tmax_K
    ) {
      message = [
        message,
        'Some gas correlations end below the widest ceiling; properties may be unavailable or extrapolated.',
      ]
        .filter(Boolean)
        .join(' ');
    }

    const decompositionTemperature_K = CompoundDecomposition.temperature_K(record);
    const estimatedDecompositionTemperature_K =
      CompoundDecomposition.estimatedTemperature_K(record);
    const TmaxBeforeTd = Tmax_K;
    Tmax_K = CompoundDecomposition.capTmax(Tmax_K, decompositionTemperature_K);
    message = [
      message,
      CompoundDecomposition.capMessage(TmaxBeforeTd, decompositionTemperature_K),
      CompoundDecomposition.estimateMessage(estimatedDecompositionTemperature_K),
    ]
      .filter(Boolean)
      .join(' ') || undefined;

    if (capable && Tmin_K != null && Tmax_K != null && Tmin_K >= Tmax_K) {
      message = [
        message,
        `Boiling temperature (${Tmin_K.toFixed(2)} K) is at or above the gas upper limit `
        + `(${Tmax_K.toFixed(2)} K); window collapsed to Tmin.`,
      ]
        .filter(Boolean)
        .join(' ');
      Tmax_K = Tmin_K;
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
      boilingPoint_K,
      boilingPointSource,
      normalBoilingPoint_K: TbNormal,
      decompositionTemperature_K,
      estimatedDecompositionTemperature_K,
      ...(message ? { message } : {}),
    };
  }

  /** True when any gas Cp (equation or NASA) / μ / λ is published (partial OK). */
  static hasGasData(meta: CompoundDataIndexEntry): boolean {
    const equations = meta.equations ?? {};
    const hasVis = (equations.viscosity ?? []).includes('gas');
    const hasLam = (equations.thermalConductivity ?? []).includes('gas');
    const hasCp =
      (equations.heatCapacity ?? []).includes('gas')
      || Boolean(meta.nasa7?.length)
      || Boolean(meta.nasa9?.length);
    return hasVis || hasLam || hasCp;
  }

  /** True when gas μ, λ and Cp (equation or NASA) are all available (full transport). */
  static hasGasTransport(meta: CompoundDataIndexEntry): boolean {
    const equations = meta.equations ?? {};
    const hasVis = (equations.viscosity ?? []).includes('gas');
    const hasLam = (equations.thermalConductivity ?? []).includes('gas');
    const hasCp =
      (equations.heatCapacity ?? []).includes('gas')
      || Boolean(meta.nasa7?.length)
      || Boolean(meta.nasa9?.length);
    return hasVis && hasLam && hasCp;
  }

  /**
   * Solve Psat(T) = P_Pa. Prefers the published [min, max]; extrapolates with a wide
   * bracket when P lies outside that span (Tb depends on P — not the 1 atm normal Tb).
   */
  static boilingTemperatureFromVaporPressure(
    entry: EquationValue,
    P_Pa: number,
  ): BoilingTemperatureSolve | null {
    if (!(P_Pa > 0)) return null;
    if (entry.min == null || entry.max == null) return null;
    const { lo, hi } = EquationValidity.clampLimits(entry.min, entry.max);
    if (!(hi > lo) || !Number.isFinite(lo) || !Number.isFinite(hi)) return null;

    const method = Common.equation(entry.type);
    const k = entry.k ?? 1;
    const absLo = BOILING_TEMPERATURE.extrapolationTmin_K;
    const absHi = BOILING_TEMPERATURE.extrapolationTmax_K;
    // Wide limits so Psat(T) is not clamped when bracketing outside the published range.
    const psat = (T: number) => method.calculate(T, entry.vars as never, absLo, absHi, k);

    const pLo = psat(lo);
    const pHi = psat(hi);
    if (![pLo, pHi].every(Number.isFinite)) return null;
    const increasing = pHi >= pLo;
    const pMin = Math.min(pLo, pHi);
    const pMax = Math.max(pLo, pHi);
    const tol = BOILING_TEMPERATURE.pressureSpanTolerance;

    let a = lo;
    let b = hi;
    let extrapolated = false;

    if (P_Pa <= pMax * (1 + tol) && P_Pa >= pMin * (1 - tol)) {
      // Inside (or within tolerance of) the published span.
    } else if (increasing && P_Pa > pMax) {
      extrapolated = true;
      a = hi;
      b = absHi;
      if (psat(b) < P_Pa) return null;
    } else if (increasing && P_Pa < pMin) {
      extrapolated = true;
      a = absLo;
      b = lo;
      if (psat(a) > P_Pa) return null;
    } else if (!increasing && P_Pa > pMax) {
      extrapolated = true;
      a = absLo;
      b = lo;
      if (psat(a) < P_Pa) return null;
    } else if (!increasing && P_Pa < pMin) {
      extrapolated = true;
      a = hi;
      b = absHi;
      if (psat(b) > P_Pa) return null;
    } else {
      return null;
    }

    for (let i = 0; i < BOILING_TEMPERATURE.binarySearchIterations; i++) {
      const mid = 0.5 * (a + b);
      if (psat(mid) < P_Pa) a = mid;
      else b = mid;
    }
    const T_K = 0.5 * (a + b);
    if (!Number.isFinite(T_K)) return null;
    if (!extrapolated && (T_K < lo - 1e-6 || T_K > hi + 1e-6)) extrapolated = true;
    return { T_K, extrapolated };
  }

  /**
   * Prefer an equation whose range covers a nominal temperature, else `values[def]`.
   */
  static pickVaporPressureEquation(
    bucket: { def: number; values: EquationValue[] } | undefined,
    preferT_K = BOILING_TEMPERATURE.preferT_K,
  ): EquationValue | undefined {
    if (!bucket?.values.length) return undefined;
    const covering = bucket.values.find(
      (row) => row.min != null && row.max != null && preferT_K >= row.min && preferT_K <= row.max,
    );
    if (covering) return covering;
    return bucket.values[bucket.def] ?? bucket.values[0];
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

  private static normalBoilingPoint(record: CompoundDataRecord): number | null {
    const rows = record.properties?.boilingPoint;
    if (!rows?.length) return null;
    const value = rows.find((row) => typeof row.value === 'number')?.value;
    return typeof value === 'number' ? value : null;
  }

  /** Overlapping gas correlation ceiling (min of published maxima). */
  private static gasEquationMax(record: CompoundDataRecord): number | null {
    const maxima = CompoundGasBounds.gasEquationExtrema(record, 'max');
    if (!maxima.length) return null;
    return Math.min(...maxima);
  }

  /** Widest gas correlation ceiling (max of published maxima) for a usable T window. */
  private static gasEquationCeiling(record: CompoundDataRecord): number | null {
    const maxima = CompoundGasBounds.gasEquationExtrema(record, 'max');
    if (!maxima.length) return null;
    return Math.max(...maxima);
  }

  /** Lowest gas correlation floor when Tb is unknown. */
  private static gasEquationFloor(record: CompoundDataRecord): number | null {
    const minima = CompoundGasBounds.gasEquationExtrema(record, 'min');
    if (!minima.length) return null;
    return Math.min(...minima);
  }

  private static gasEquationExtrema(
    record: CompoundDataRecord,
    edge: 'min' | 'max',
  ): number[] {
    const buckets = [
      CompoundGasBounds.equationBucket(record.equations?.heatCapacity?.gas),
      CompoundGasBounds.equationBucket(record.equations?.viscosity?.gas),
      CompoundGasBounds.equationBucket(record.equations?.thermalConductivity?.gas),
    ].filter(Boolean) as Array<{ def: number; values: EquationValue[] }>;

    const values: number[] = [];
    for (const bucket of buckets) {
      for (const row of bucket.values) {
        const edgeValue = edge === 'min' ? row.min : row.max;
        if (edgeValue != null && Number.isFinite(edgeValue)) values.push(edgeValue);
      }
    }
    return values;
  }

  private static resolveRegistryKey(id: string): string | undefined {
    const binding = (GAS_COMPOUND_BINDING as Record<string, { formula: string; nasa7Key: string }>)[id];
    if (!binding) return undefined;
    const index = CompoundData.loadIndex();
    const hill = CompoundText.hillFormula(binding.formula);
    const candidates = (index.byFormula[hill] ?? [])
      .map((cid) => ({ id: cid, meta: index.compounds[cid] }))
      .filter((row) => row.meta?.nasa7?.includes(binding.nasa7Key));
    return candidates[0]?.id;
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
    const registryId = CompoundGasBounds.resolveRegistryKey(id);
    const lookupId = registryId
      ?? (index.compounds[id] ? id : undefined)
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
