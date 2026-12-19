import { SOLUTION_DATA_MODEL } from '../constants/solution-data-model.constants';
import { ASEYEV_WATER } from '../constants/aseyev-water.constants';
import { PropertyPrediction } from '../types/property-prediction.type';
import { AseyevViscosity } from './aseyev-viscosity';
import { Laliberte2009 } from './laliberte-2009';
import { SolutionDataCoverage } from './solution-data-coverage';
import { SolutionDataStore } from './solution-data-store';
import { SolutionModelEvaluateArgs } from '../types/solution-model-evaluate-args.type';
import { SolutionPropertyPrediction } from './solution-property-prediction';

/** Viscosity evaluators for each registered solution-data model. */
export class SolutionViscosityModelEvaluate {
  static run(args: SolutionModelEvaluateArgs): PropertyPrediction | undefined {
    const { solute, modelId, massFraction, temperatureK } = args;
    const temperatureC = temperatureK - 273.15;
    if (modelId === SOLUTION_DATA_MODEL.LALIBERTE_2009) {
      const block = SolutionDataCoverage.coefficientsBlock(solute, 'viscosity', modelId);
      if (!block) return undefined;
      return SolutionPropertyPrediction.ready(
        Laliberte2009.viscosity(massFraction, temperatureC, block),
        'Pa.s',
        modelId,
        block.basis?.ref,
      );
    }
    if (modelId === SOLUTION_DATA_MODEL.ASEYEV_METHODS) {
      const model = SolutionDataStore.loadModelFile('viscosity', modelId);
      if (!model) return undefined;
      const group = SolutionDataCoverage.matchingTableGroup(
        model,
        solute,
        massFraction * ASEYEV_WATER.MASS_PERCENT_SCALE,
        temperatureC,
      );
      if (!group) return undefined;
      return SolutionPropertyPrediction.ready(
        AseyevViscosity.solution(massFraction, temperatureC, group),
        'Pa.s',
        modelId,
        typeof model.basis?.ref === 'string' ? model.basis.ref : undefined,
      );
    }
    return undefined;
  }
}
