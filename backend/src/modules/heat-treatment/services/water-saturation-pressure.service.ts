import { Injectable } from '@nestjs/common';
import { CompoundData } from '../../../common/thermal/utils/compound-data/compound-data';
import { CompoundPropertyResolver } from '../../../common/thermal/utils/compound-properties/compound-property-resolver';
import { EquationValue } from '../../../common/thermal/types/equation-value.type';
import { EvaluationResult } from '../../../common/thermal/types/evaluation-result.type';
import { SOLUTION_PROPERTY } from '../constants/solution-property.constants';

/**
 * Pure-water saturation pressure from the catalogue vapour-pressure equation.
 * Conde θ = T/Tc uses the critical temperature of that same equation.
 */
@Injectable()
export class WaterSaturationPressureService {
  private readonly resolver: CompoundPropertyResolver;
  private readonly criticalK: number | undefined;

  constructor() {
    const meta = CompoundData.loadIndex().compounds[SOLUTION_PROPERTY.WATER_COMPOUND_ID];
    if (!meta) {
      throw new Error(`Compound ${SOLUTION_PROPERTY.WATER_COMPOUND_ID} is not in the catalogue`);
    }
    const record = CompoundData.loadFile(meta.file).entries[meta.entry];
    const list = record?.equations?.vaporPressure?.liquid;
    if (!record || !list || list.def === null || list.values.length === 0) {
      throw new Error('Water has no liquid vapour-pressure equation');
    }
    const values = list.values.map((row) => CompoundData.toEquationValue(row));
    const selected = values[list.def] ?? values[0];
    this.criticalK = WaterSaturationPressureService.readCriticalTemperature(selected);
    const molarMass = record.Mr;
    if (molarMass === undefined) throw new Error('Water record has no molar mass');
    this.resolver = new CompoundPropertyResolver({
      name: meta.name ?? 'Water',
      chemicalFormula: meta.displayFormula,
      Mr: molarMass,
      vaporPressure: { def: list.def, values },
    });
  }

  /** Psat [Pa]. Callers must refuse the result when `validity.inRange` is false. */
  saturationPressure(temperatureK: number): EvaluationResult {
    return this.resolver.vaporPressureResult(temperatureK);
  }

  /** Critical temperature [K] printed on the selected vapour-pressure equation. */
  criticalTemperature(): number | undefined {
    return this.criticalK;
  }

  private static readCriticalTemperature(entry: EquationValue): number | undefined {
    const tc = entry.vars.Tc;
    return typeof tc === 'number' && Number.isFinite(tc) ? tc : undefined;
  }
}
