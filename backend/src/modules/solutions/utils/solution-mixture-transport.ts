import { ASEYEV_WATER } from '../../heat-treatment/constants/aseyev-water.constants';
import { SOLUTION_DATA_MODEL } from '../../heat-treatment/constants/solution-data-model.constants';
import { PropertyRangeFlag } from '../../heat-treatment/enums/property-range-flag.enum';
import { PropertyPrediction } from '../../heat-treatment/types/property-prediction.type';
import { Laliberte2009MixtureComponent } from '../../heat-treatment/types/laliberte-2009-mixture-component.type';
import { Laliberte2009Mixture } from '../../heat-treatment/utils/laliberte-2009-mixture';
import { MagomedovConductivity } from '../../heat-treatment/utils/magomedov-conductivity';
import { MohamadConductivity } from '../../heat-treatment/utils/mohamad-conductivity';
import { SolutionDataCoverage } from '../../heat-treatment/utils/solution-data-coverage';
import { SolutionDataStore } from '../../heat-treatment/utils/solution-data-store';
import { SolutionPropertyPrediction } from '../../heat-treatment/utils/solution-property-prediction';
import { SOLUTION_MIXTURE } from '../constants/solution-mixture.constants';
import { SolutionMixtureQuery } from '../types/solution-mixture-query.type';

/**
 * Mixture transport: measured points first, then Laliberté 2009 for
 * density / viscosity / heat capacity and Magomedov or Mohamad for λ.
 */
export class SolutionMixtureTransport {
  static density(
    query: SolutionMixtureQuery,
    measured: PropertyPrediction,
  ): PropertyPrediction {
    return SolutionMixtureTransport.preferMeasured(
      measured,
      SolutionMixtureTransport.laliberte(query, 'density', 'kg/m3', Laliberte2009Mixture.density),
    );
  }

  static viscosity(
    query: SolutionMixtureQuery,
    measured: PropertyPrediction,
  ): PropertyPrediction {
    return SolutionMixtureTransport.preferMeasured(
      measured,
      SolutionMixtureTransport.laliberte(
        query,
        'viscosity',
        'Pa.s',
        Laliberte2009Mixture.viscosity,
      ),
    );
  }

  static heatCapacity(
    query: SolutionMixtureQuery,
    measured: PropertyPrediction,
  ): PropertyPrediction {
    return SolutionMixtureTransport.preferMeasured(
      measured,
      SolutionMixtureTransport.laliberte(
        query,
        'heatCapacity',
        'J/(kg.K)',
        Laliberte2009Mixture.heatCapacity,
      ),
    );
  }

  static thermalConductivity(
    query: SolutionMixtureQuery,
    measured: PropertyPrediction,
  ): PropertyPrediction {
    if (measured.flag === PropertyRangeFlag.InRange) return measured;
    const calculated = SolutionMixtureTransport.magomedov(query)
      ?? SolutionMixtureTransport.mohamad(query);
    return SolutionMixtureTransport.preferMeasured(measured, calculated);
  }

  private static preferMeasured(
    measured: PropertyPrediction,
    calculated: PropertyPrediction | undefined,
  ): PropertyPrediction {
    if (measured.flag === PropertyRangeFlag.InRange) return measured;
    if (!calculated) return measured;
    return { ...calculated, measuredNearby: measured.measuredNearby };
  }

  private static laliberte(
    query: SolutionMixtureQuery,
    property: string,
    unit: string,
    evaluate: (
      components: ReadonlyArray<Laliberte2009MixtureComponent>,
      temperatureC: number,
    ) => number | undefined,
  ): PropertyPrediction | undefined {
    const parts: Laliberte2009MixtureComponent[] = [];
    let ref: string | undefined;
    for (const component of query.components) {
      const block = SolutionDataCoverage.coefficientsBlock(
        component.solute,
        property,
        SOLUTION_DATA_MODEL.LALIBERTE_2009,
      );
      if (!block?.coefficients) return undefined;
      if (!ref && typeof block.basis?.ref === 'string') ref = block.basis.ref;
      parts.push({ massFraction: component.massFraction, block });
    }
    return SolutionPropertyPrediction.ready(
      evaluate(parts, query.temperatureK - SOLUTION_MIXTURE.CELSIUS_OFFSET_K),
      unit,
      SOLUTION_MIXTURE.LALIBERTE_MODEL,
      ref,
    );
  }

  private static magomedov(query: SolutionMixtureQuery): PropertyPrediction | undefined {
    const model = SolutionDataStore.loadModelFile(
      'thermalConductivity',
      SOLUTION_DATA_MODEL.MAGOMEDOV_1998,
    );
    if (!model?.constants) return undefined;
    const parts: Array<{ a: number; massPercent: number }> = [];
    for (const component of query.components) {
      const salt = SolutionDataCoverage.saltRow(model, component.solute);
      if (typeof salt?.a !== 'number') return undefined;
      parts.push({
        a: salt.a,
        massPercent: component.massFraction * ASEYEV_WATER.MASS_PERCENT_SCALE,
      });
    }
    const value = MagomedovConductivity.waterPolynomial(
      query.temperatureK,
      query.pressurePa / SOLUTION_MIXTURE.PA_PER_MPA,
      parts,
      model.constants as {
        cubicFactor: number;
        pressureTerm: number;
        waterT3: number;
        waterT2: number;
        waterT: number;
        waterConstant: number;
        waterPressureTemperature: number;
      },
    );
    return SolutionPropertyPrediction.ready(
      value,
      'W/(m.K)',
      SOLUTION_MIXTURE.MAGOMEDOV_MODEL,
      typeof model.basis?.ref === 'string' ? model.basis.ref : undefined,
    );
  }

  private static mohamad(query: SolutionMixtureQuery): PropertyPrediction | undefined {
    const model = SolutionDataStore.loadModelFile(
      'thermalConductivity',
      SOLUTION_DATA_MODEL.MOHAMAD_2022,
    );
    if (!model) return undefined;
    const parts: Array<{ a: number; massPercent: number }> = [];
    for (const component of query.components) {
      const system = SolutionDataCoverage.systemRow(model, component.solute);
      if (typeof system?.a !== 'number') return undefined;
      parts.push({
        a: system.a,
        massPercent: component.massFraction * ASEYEV_WATER.MASS_PERCENT_SCALE,
      });
    }
    return SolutionPropertyPrediction.ready(
      MohamadConductivity.mixture(
        parts,
        query.temperatureK,
        query.pressurePa / SOLUTION_MIXTURE.PA_PER_MPA,
        model,
        SolutionDataStore.loadModelFile(
          'thermalConductivity',
          SOLUTION_DATA_MODEL.MAGOMEDOV_1998,
        ),
      ),
      'W/(m.K)',
      SOLUTION_MIXTURE.MOHAMAD_MODEL,
      typeof model.basis?.ref === 'string' ? model.basis.ref : undefined,
    );
  }
}
