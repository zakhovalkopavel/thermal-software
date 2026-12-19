import { SolutionDataModel } from '../types/solution-data-model.type';
import { SolutionDataSpeciesRow } from '../types/solution-data-species-row.type';
import { MagomedovConductivity } from './magomedov-conductivity';

/**
 * Mohamad–Jawad 2022 system formula (5).
 * Uses Magomedov water polynomial constants when Mohamad does not store λ_W.
 */
export class MohamadConductivity {
  static system(
    massPercent: number,
    temperatureK: number,
    pressureMPa: number,
    system: SolutionDataSpeciesRow,
    mohamad: SolutionDataModel,
    magomedovWater: SolutionDataModel | undefined,
  ): number | undefined {
    if (typeof system.a !== 'number') return undefined;
    if (!(massPercent >= 0) || !(temperatureK > 0) || !(pressureMPa >= 0)) return undefined;
    const waterConstants = MohamadConductivity.waterConstants(magomedovWater);
    if (!waterConstants) return undefined;
    const pureWater = MagomedovConductivity.waterPolynomial(
      temperatureK,
      pressureMPa,
      [],
      waterConstants,
    );
    const cubic = mohamad.constants?.cubicMassPercent ?? 2e-4;
    const pressureTerm = mohamad.constants?.conductivityPressureTerm ?? 2e-8;
    const bracket = (1 - (system.a * massPercent + cubic * massPercent ** 3))
      - pressureTerm * pressureMPa * temperatureK * massPercent;
    const value = pureWater * bracket;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  /**
   * Formula (5) for several systems. The cubic term uses the total mass
   * percent \(c = \sum_i c_i\), matching the single-salt evaluator.
   */
  static mixture(
    components: ReadonlyArray<{ a: number; massPercent: number }>,
    temperatureK: number,
    pressureMPa: number,
    mohamad: SolutionDataModel,
    magomedovWater: SolutionDataModel | undefined,
  ): number | undefined {
    if (components.length === 0) return undefined;
    if (!(temperatureK > 0) || !(pressureMPa >= 0)) return undefined;
    const waterConstants = MohamadConductivity.waterConstants(magomedovWater);
    if (!waterConstants) return undefined;
    const pureWater = MagomedovConductivity.waterPolynomial(
      temperatureK,
      pressureMPa,
      [],
      waterConstants,
    );
    const cubic = mohamad.constants?.cubicMassPercent ?? 2e-4;
    const pressureTerm = mohamad.constants?.conductivityPressureTerm ?? 2e-8;
    let massPercentSum = 0;
    let coefficientSum = 0;
    for (const component of components) {
      if (!(component.massPercent >= 0) || !Number.isFinite(component.a)) return undefined;
      massPercentSum += component.massPercent;
      coefficientSum += component.a * component.massPercent;
    }
    const bracket = (1 - (coefficientSum + cubic * massPercentSum ** 3))
      - pressureTerm * pressureMPa * temperatureK * massPercentSum;
    const value = pureWater * bracket;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  private static waterConstants(model: SolutionDataModel | undefined): {
    cubicFactor: number;
    pressureTerm: number;
    waterT3: number;
    waterT2: number;
    waterT: number;
    waterConstant: number;
    waterPressureTemperature: number;
  } | undefined {
    const c = model?.constants;
    if (!c) return undefined;
    const keys = [
      'cubicFactor', 'pressureTerm', 'waterT3', 'waterT2',
      'waterT', 'waterConstant', 'waterPressureTemperature',
    ] as const;
    const out: Record<string, number> = {};
    for (const key of keys) {
      const value = c[key];
      if (typeof value !== 'number') return undefined;
      out[key] = value;
    }
    return out as {
      cubicFactor: number;
      pressureTerm: number;
      waterT3: number;
      waterT2: number;
      waterT: number;
      waterConstant: number;
      waterPressureTemperature: number;
    };
  }
}
