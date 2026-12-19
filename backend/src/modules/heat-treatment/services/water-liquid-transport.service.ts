import { Injectable } from '@nestjs/common';
import { CompoundData } from '../../../common/thermal/utils/compound-data/compound-data';
import { CompoundPropertyResolver } from '../../../common/thermal/utils/compound-properties/compound-property-resolver';
import { CompoundValue } from '../../../common/thermal/types/compound-value.type';
import { SOLUTION_PROPERTY } from '../constants/solution-property.constants';

/**
 * Pure-water liquid thermal conductivity from the catalogue compound equations.
 */
@Injectable()
export class WaterLiquidTransportService {
  private readonly resolver: CompoundPropertyResolver;

  constructor() {
    const meta = CompoundData.loadIndex().compounds[SOLUTION_PROPERTY.WATER_COMPOUND_ID];
    if (!meta) {
      throw new Error(`Compound ${SOLUTION_PROPERTY.WATER_COMPOUND_ID} is not in the catalogue`);
    }
    const record = CompoundData.loadFile(meta.file).entries[meta.entry];
    if (!record?.Mr) throw new Error('Water record has no molar mass');
    const list = record.equations?.thermalConductivity?.liquid;
    const compound: CompoundValue = {
      name: meta.name ?? 'Water',
      chemicalFormula: meta.displayFormula,
      Mr: record.Mr,
      thermalConductivity: list && list.def !== null && list.values.length > 0
        ? {
          def: list.def,
          values: list.values.map((row) => CompoundData.toEquationValue(row)),
        }
        : undefined,
    };
    this.resolver = new CompoundPropertyResolver(compound);
  }

  thermalConductivity(temperatureK: number): number | undefined {
    try {
      const result = this.resolver.thermalConductivityResult(temperatureK);
      return result.validity.inRange && Number.isFinite(result.value) ? result.value : undefined;
    } catch {
      return undefined;
    }
  }
}
