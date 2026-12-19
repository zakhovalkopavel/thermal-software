import { SOLUTION_DATA_MODEL } from '../constants/solution-data-model.constants';
import { ASEYEV_WATER } from '../constants/aseyev-water.constants';
import { PropertyPrediction } from '../types/property-prediction.type';
import { AseyevHeatCapacity } from './aseyev-heat-capacity';
import { Laliberte2009 } from './laliberte-2009';
import { SolutionDataCoverage } from './solution-data-coverage';
import { SolutionDataStore } from './solution-data-store';
import { SolutionModelEvaluateArgs } from '../types/solution-model-evaluate-args.type';
import { SolutionPropertyPrediction } from './solution-property-prediction';

/** Heat-capacity evaluators for each registered solution-data model. */
export class SolutionHeatCapacityModelEvaluate {
  static run(args: SolutionModelEvaluateArgs): PropertyPrediction | undefined {
    const { solute, modelId, massFraction, temperatureK } = args;
    const temperatureC = temperatureK - 273.15;
    if (modelId === SOLUTION_DATA_MODEL.LALIBERTE_2009) {
      const block = SolutionDataCoverage.coefficientsBlock(solute, 'heatCapacity', modelId);
      if (!block) return undefined;
      return SolutionPropertyPrediction.ready(
        Laliberte2009.heatCapacity(massFraction, temperatureC, block),
        'J/(kg.K)',
        modelId,
        block.basis?.ref,
      );
    }
    if (modelId === SOLUTION_DATA_MODEL.ASEYEV_METHODS) {
      const model = SolutionDataStore.loadModelFile('heatCapacity', modelId);
      if (!model) return undefined;
      const group = SolutionDataCoverage.matchingTableGroup(
        model,
        solute,
        massFraction * ASEYEV_WATER.MASS_PERCENT_SCALE,
        temperatureC,
      );
      if (!group) return undefined;
      return SolutionPropertyPrediction.ready(
        AseyevHeatCapacity.solution(massFraction, temperatureC, group),
        'J/(kg.K)',
        modelId,
        typeof model.basis?.ref === 'string' ? model.basis.ref : undefined,
      );
    }
    return undefined;
  }
}
