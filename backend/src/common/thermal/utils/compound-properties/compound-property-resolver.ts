import { CompoundValue } from '../../types/compound-value.type';
import { EquationValue } from '../../types/equation-value.type';
import { EvaluationResult } from '../../types/evaluation-result.type';
import { EquationValidity } from '../equation-validity';
import { compoundNasaThermo, evaluateNasaThermo } from '../nasa';
import type { NasaThermoProperty } from '../nasa';
import { heatCapacityEntries } from './heat-capacity-entries.util';
import { SolidThermoFromCp } from './solid-thermo-from-cp';
import { PreferredApprox } from './types/preferred-approx.type';
import { CompoundPropertyEntry } from './compound-property-entry';

const NO_THERMO_MESSAGE =
  'No NASA data, and no ΔHf°298 + S°298 + Cp for the Cp-integral path.';

/**
 * Hides all property calculation details from callers.
 * Use this instead of accessing compound data directly.
 *
 * Number-returning methods keep prior call sites working; `*Result` variants
 * attach structured temperature-boundary validity (Plan 3).
 */
export class CompoundPropertyResolver {
  constructor(private readonly compound: CompoundValue) {}

  // ─── Heat capacity ──────────────────────────────────────────────────────────

  /**
   * Isobaric molar heat capacity Cp [J/(mol·K)] at temperature T [K].
   * @param preferred  Index or RefKey into `heatCapacityEntries`; default NASA-9, else NASA-7, else `def`.
   */
  heatCapacity(T: number, preferred?: PreferredApprox): number {
    return this.heatCapacityResult(T, preferred).value;
  }

  heatCapacityResult(T: number, preferred?: PreferredApprox): EvaluationResult {
    const entry = CompoundPropertyEntry.resolve(heatCapacityEntries(this.compound), preferred, T);
    return EquationValidity.evaluateEquation(entry, T);
  }

  /**
   * Average Cp [J/(mol·K)] over [T1, T2].
   * @param preferred  Index or RefKey into `heatCapacityEntries`; default NASA-9, else NASA-7, else `def`.
   */
  heatCapacityAverage(T1: number, T2: number, preferred?: PreferredApprox): number {
    return this.heatCapacityAverageResult(T1, T2, preferred).value;
  }

  heatCapacityAverageResult(T1: number, T2: number, preferred?: PreferredApprox): EvaluationResult {
    const mid = 0.5 * (T1 + T2);
    const entry = CompoundPropertyEntry.resolve(heatCapacityEntries(this.compound), preferred, mid);
    return EquationValidity.evaluateEquationAverage(entry, T1, T2);
  }

  // ─── Enthalpy ───────────────────────────────────────────────────────────────

  /**
   * Formation-referenced molar enthalpy H [J/mol] at temperature T [K].
   * NASA-9, else NASA-7, else ΔHf°298 + ∫Cp dT (needs `entropy298` and Cp); NaN otherwise.
   */
  enthalpy(T: number): number {
    return this.enthalpyResult(T).value;
  }

  enthalpyResult(T: number): EvaluationResult {
    return this.thermochemistry(T, 'enthalpy');
  }

  // ─── Entropy ────────────────────────────────────────────────────────────────

  /**
   * Molar entropy S [J/(mol·K)] at temperature T [K].
   * NASA-9, else NASA-7, else S°298 + ∫Cp/T dT (needs ΔHf°298 and Cp); NaN otherwise.
   */
  entropy(T: number): number {
    return this.entropyResult(T).value;
  }

  entropyResult(T: number): EvaluationResult {
    return this.thermochemistry(T, 'entropy');
  }

  // ─── Gibbs energy ───────────────────────────────────────────────────────────

  /**
   * Molar Gibbs free energy G = H − T·S [J/mol] at temperature T [K].
   * NASA-9, else NASA-7, else the Cp-integral path; NaN without data.
   */
  gibbsEnergy(T: number): number {
    return this.gibbsEnergyResult(T).value;
  }

  gibbsEnergyResult(T: number): EvaluationResult {
    return this.thermochemistry(T, 'gibbsEnergy');
  }

  // ─── Viscosity ──────────────────────────────────────────────────────────────

  /**
   * Dynamic viscosity μ [Pa·s] at temperature T [K].
   * @param preferred  Index or RefKey to select approximation; default uses `def`.
   */
  viscosity(T: number, preferred?: PreferredApprox): number {
    return this.viscosityResult(T, preferred).value;
  }

  viscosityResult(T: number, preferred?: PreferredApprox): EvaluationResult {
    const bucket = this.compound.viscosity;
    if (!bucket?.values.length) return CompoundPropertyResolver.unavailable(T, 'No viscosity/conductivity data');
    return EquationValidity.evaluateEquation(CompoundPropertyEntry.resolve(bucket, preferred, T), T);
  }

  // ─── Thermal conductivity ───────────────────────────────────────────────────

  /**
   * Thermal conductivity λ [W/(m·K)] at temperature T [K].
   * @param preferred  Index or RefKey to select approximation; default uses `def`.
   */
  thermalConductivity(T: number, preferred?: PreferredApprox): number {
    return this.thermalConductivityResult(T, preferred).value;
  }

  thermalConductivityResult(T: number, preferred?: PreferredApprox): EvaluationResult {
    const bucket = this.compound.thermalConductivity;
    if (!bucket?.values.length) return CompoundPropertyResolver.unavailable(T, 'No viscosity/conductivity data');
    return EquationValidity.evaluateEquation(CompoundPropertyEntry.resolve(bucket, preferred, T), T);
  }

  /** Average thermal conductivity λ [W/(m·K)] over [T1, T2]. */
  thermalConductivityAverage(T1: number, T2: number, preferred?: PreferredApprox): number {
    return this.thermalConductivityAverageResult(T1, T2, preferred).value;
  }

  thermalConductivityAverageResult(
    T1: number,
    T2: number,
    preferred?: PreferredApprox,
  ): EvaluationResult {
    const bucket = this.compound.thermalConductivity;
    if (!bucket?.values.length) {
      return CompoundPropertyResolver.unavailable(0.5 * (T1 + T2), 'No viscosity/conductivity data');
    }
    const mid = 0.5 * (T1 + T2);
    return EquationValidity.evaluateEquationAverage(CompoundPropertyEntry.resolve(bucket, preferred, mid), T1, T2);
  }

  // ─── Density ────────────────────────────────────────────────────────────────

  /**
   * Mass density ρ [kg/m³] at temperature T [K] from the liquid `density` bucket.
   * @param preferred  Index or RefKey to select approximation; default uses `def`.
   */
  density(T: number, preferred?: PreferredApprox): number {
    return this.densityResult(T, preferred).value;
  }

  densityResult(T: number, preferred?: PreferredApprox): EvaluationResult {
    const bucket = this.compound.density;
    if (!bucket?.values.length) return CompoundPropertyResolver.unavailable(T, 'No density data');
    return EquationValidity.evaluateEquation(CompoundPropertyEntry.resolve(bucket, preferred, T), T);
  }

  // ─── Enthalpy of vaporization ───────────────────────────────────────────────

  /**
   * Molar enthalpy of vaporization ΔH_vap [J/mol] at temperature T [K].
   * @param preferred  Index or RefKey to select approximation; default uses `def`.
   */
  enthalpyVaporization(T: number, preferred?: PreferredApprox): number {
    return this.enthalpyVaporizationResult(T, preferred).value;
  }

  enthalpyVaporizationResult(T: number, preferred?: PreferredApprox): EvaluationResult {
    const bucket = this.compound.enthalpyVaporization;
    if (!bucket?.values.length) {
      return CompoundPropertyResolver.unavailable(T, 'No enthalpy of vaporization data');
    }
    return EquationValidity.evaluateEquation(CompoundPropertyEntry.resolve(bucket, preferred, T), T);
  }

  // ─── Vapour pressure ────────────────────────────────────────────────────────

  /**
   * Saturation pressure Psat [Pa] at temperature T [K].
   * @param preferred  Index or RefKey to select approximation; default uses `def`.
   */
  vaporPressure(T: number, preferred?: PreferredApprox): number {
    return this.vaporPressureResult(T, preferred).value;
  }

  vaporPressureResult(T: number, preferred?: PreferredApprox): EvaluationResult {
    const bucket = this.compound.vaporPressure;
    if (!bucket?.values.length) {
      return CompoundPropertyResolver.unavailable(T, 'No vapor pressure data');
    }
    return EquationValidity.evaluateEquation(CompoundPropertyEntry.resolve(bucket, preferred, T), T);
  }

  // ─── Surface tension ────────────────────────────────────────────────────────

  /**
   * Surface tension σ [N/m] at temperature T [K] from the liquid `surfaceTension` bucket.
   * @param preferred  Index or RefKey to select approximation; default uses `def`.
   */
  surfaceTension(T: number, preferred?: PreferredApprox): number {
    return this.surfaceTensionResult(T, preferred).value;
  }

  surfaceTensionResult(T: number, preferred?: PreferredApprox): EvaluationResult {
    const bucket = this.compound.surfaceTension;
    if (!bucket?.values.length) {
      return CompoundPropertyResolver.unavailable(T, 'No surface tension data');
    }
    return EquationValidity.evaluateEquation(CompoundPropertyEntry.resolve(bucket, preferred, T), T);
  }

  // ─── Water solubility ───────────────────────────────────────────────────────

  /** Solubility of the liquid in water, mass fraction [-], at temperature T [K]. */
  waterSolubilityResult(T: number, preferred?: PreferredApprox): EvaluationResult {
    const bucket = this.compound.waterSolubility;
    if (!bucket?.values.length) {
      return CompoundPropertyResolver.unavailable(T, 'No water solubility data');
    }
    return EquationValidity.evaluateEquation(CompoundPropertyEntry.resolve(bucket, preferred, T), T);
  }

  // ─── Internals ──────────────────────────────────────────────────────────────

  /** NASA first, then the Cp-integral path (ΔHf°298 + S°298 + Cp), else NaN. */
  private thermochemistry(T: number, property: Exclude<NasaThermoProperty, 'cp'>): EvaluationResult {
    const nasa = compoundNasaThermo(this.compound);
    if (nasa) return evaluateNasaThermo(nasa, property, T);
    const cp = this.solidHeatCapacityEntry(T);
    if (!cp) return CompoundPropertyResolver.unavailable(T, NO_THERMO_MESSAGE);
    if (property === 'enthalpy') return SolidThermoFromCp.enthalpy(this.compound, cp, T);
    if (property === 'entropy') return SolidThermoFromCp.entropy(this.compound, cp, T);
    return SolidThermoFromCp.gibbs(this.compound, cp, T);
  }

  /** Cp equation for the Cp-integral path; undefined when ΔHf°298, S°298 or Cp is missing. */
  private solidHeatCapacityEntry(T: number): EquationValue | undefined {
    if (!SolidThermoFromCp.available(this.compound)) return undefined;
    try {
      return CompoundPropertyEntry.resolve(heatCapacityEntries(this.compound), undefined, T);
    } catch {
      return undefined;
    }
  }

  private static unavailable(T: number, message: string): EvaluationResult {
    return {
      value: NaN,
      validity: {
        requestedT: T,
        effectiveT: T,
        min: null,
        max: null,
        inRange: false,
        rangeUnknown: true,
        action: 'none',
        message,
      },
    };
  }
}
