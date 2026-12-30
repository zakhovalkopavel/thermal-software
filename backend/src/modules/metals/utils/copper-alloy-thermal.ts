import { cubicSpline } from '../../../common/utils/interpolation';
import { COPPER_ALLOY_THERMAL } from '../data/copper-alloy-thermal.data';
import { CopperAlloyThermalEntry } from '../types/copper-alloy-thermal-entry.type';

type Knot = { T_K: number; value: number };

const COPPER_ALLOY_THERMAL_MAP = new Map(
  COPPER_ALLOY_THERMAL.map((entry) => [entry.materialId, entry]),
);

/** Lookup and clamped interpolation of Incropera copper-alloy wall properties. */
export class CopperAlloyThermal {
  static list(): CopperAlloyThermalEntry[] {
    return COPPER_ALLOY_THERMAL;
  }

  static get(materialId: string): CopperAlloyThermalEntry | undefined {
    return COPPER_ALLOY_THERMAL_MAP.get(materialId);
  }

  static lambda(materialId: string, T_K: number): number | undefined {
    const entry = CopperAlloyThermal.get(materialId);
    return entry ? CopperAlloyThermal.evaluate(entry.thermalConductivity, T_K) : undefined;
  }

  static density(materialId: string): number | undefined {
    return CopperAlloyThermal.get(materialId)?.density_kg_m3;
  }

  static specificHeat(materialId: string, T_K: number): number | undefined {
    const entry = CopperAlloyThermal.get(materialId);
    return entry ? CopperAlloyThermal.evaluate(entry.specificHeat, T_K) : undefined;
  }

  static meltingPoint_K(materialId: string): number | undefined {
    return CopperAlloyThermal.get(materialId)?.meltingPoint_K;
  }

  private static evaluate(knots: Knot[], T_K: number): number | undefined {
    if (!knots.length) return undefined;
    if (knots.length === 1) return knots[0].value;
    const exact = knots.find((knot) => knot.T_K === T_K);
    if (exact) return exact.value;
    const clamped_K = Math.min(Math.max(T_K, knots[0].T_K), knots[knots.length - 1].T_K);
    return cubicSpline(
      knots.map((knot) => knot.T_K),
      knots.map((knot) => knot.value),
    ).evaluate(clamped_K);
  }
}
