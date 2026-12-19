import { SOLUTION_DATA_MODEL } from '../constants/solution-data-model.constants';
import { ASEYEV_WATER } from '../constants/aseyev-water.constants';
import { PropertyPrediction } from '../types/property-prediction.type';
import { AseyevDensity } from './aseyev-density';
import { CondeTransport } from './conde-transport';
import { Laliberte2009 } from './laliberte-2009';
import { LaliberteDensity } from './laliberte-density';
import { SolutionDataCoverage } from './solution-data-coverage';
import { SolutionDataStore } from './solution-data-store';
import { SolutionModelEvaluateArgs } from '../types/solution-model-evaluate-args.type';
import { SolutionPropertyPrediction } from './solution-property-prediction';

/** Density evaluators for each registered solution-data model. */
export class SolutionDensityModelEvaluate {
  static run(args: SolutionModelEvaluateArgs): PropertyPrediction | undefined {
    const { solute, modelId, massFraction, temperatureK } = args;
    const temperatureC = temperatureK - 273.15;
    if (modelId === SOLUTION_DATA_MODEL.CONDE_2014) {
      return SolutionDensityModelEvaluate.conde(args);
    }
    if (modelId === SOLUTION_DATA_MODEL.LALIBERTE_2009) {
      const block = SolutionDataCoverage.coefficientsBlock(solute, 'density', modelId);
      if (!block) return undefined;
      return SolutionPropertyPrediction.ready(
        Laliberte2009.density(massFraction, temperatureC, block),
        'kg/m3',
        modelId,
        block.basis?.ref,
      );
    }
    if (modelId === SOLUTION_DATA_MODEL.LALIBERTE_COOPER_2004) {
      const water = Laliberte2009.waterDensity(temperatureC);
      const dataset = LaliberteDensity.loadDataset(solute);
      if (water === undefined || !dataset) return undefined;
      if (!LaliberteDensity.withinFit(dataset, massFraction, temperatureC)) return undefined;
      return SolutionPropertyPrediction.ready(
        LaliberteDensity.densityFromDataset(dataset, massFraction, temperatureC, water),
        'kg/m3',
        modelId,
        'LaliberteCooper2004',
      );
    }
    if (modelId === SOLUTION_DATA_MODEL.ASEYEV_METHODS) {
      const model = SolutionDataStore.loadModelFile('density', modelId);
      if (!model) return undefined;
      const group = SolutionDataCoverage.matchingTableGroup(
        model,
        solute,
        massFraction * ASEYEV_WATER.MASS_PERCENT_SCALE,
        temperatureC,
      );
      if (!group) return undefined;
      return SolutionPropertyPrediction.ready(
        AseyevDensity.solution(massFraction, temperatureC, group),
        'kg/m3',
        modelId,
        typeof model.basis?.ref === 'string' ? model.basis.ref : undefined,
      );
    }
    return undefined;
  }

  private static conde(args: SolutionModelEvaluateArgs): PropertyPrediction | undefined {
    const correlation = SolutionDataStore.correlation(
      args.solute,
      'density',
      SOLUTION_DATA_MODEL.CONDE_2014,
    );
    const tc = args.criticalTemperatureK;
    if (!correlation || tc === undefined) return undefined;
    if (
      args.massFraction < correlation.validRange.concentrationMin
      || args.massFraction >= correlation.validRange.concentrationMax
    ) {
      return undefined;
    }
    return SolutionPropertyPrediction.ready(
      CondeTransport.density(args.massFraction, args.temperatureK / tc, correlation),
      'kg/m3',
      SOLUTION_DATA_MODEL.CONDE_2014,
      SolutionPropertyPrediction.correlationRef(correlation),
    );
  }
}
