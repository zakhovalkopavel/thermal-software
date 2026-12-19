import { SOLUTION_DATA_MODEL } from '../constants/solution-data-model.constants';
import { ASEYEV_WATER } from '../constants/aseyev-water.constants';
import { SolutionModelEvaluateArgs } from '../types/solution-model-evaluate-args.type';
import { PropertyPrediction } from '../types/property-prediction.type';
import { AseyevThermalConductivity } from './aseyev-thermal-conductivity';
import { MagomedovConductivity } from './magomedov-conductivity';
import { MohamadConductivity } from './mohamad-conductivity';
import { SolutionDataCoverage } from './solution-data-coverage';
import { SolutionDataStore } from './solution-data-store';
import { SolutionPropertyPrediction } from './solution-property-prediction';
import { WangAnderkoConductivity } from './wang-anderko-conductivity';

/** Thermal-conductivity evaluators for each registered solution-data model. */
export class SolutionThermalConductivityModelEvaluate {
  static run(args: SolutionModelEvaluateArgs): PropertyPrediction | undefined {
    const { solute, modelId, massFraction, temperatureK, pressurePa } = args;
    const temperatureC = temperatureK - 273.15;
    const massPercent = massFraction * ASEYEV_WATER.MASS_PERCENT_SCALE;
    const pressureMPa = pressurePa / 1e6;
    if (modelId === SOLUTION_DATA_MODEL.MAGOMEDOV_1998) {
      const model = SolutionDataStore.loadModelFile('thermalConductivity', modelId);
      const salt = model ? SolutionDataCoverage.saltRow(model, solute) : undefined;
      if (!model || typeof salt?.a !== 'number' || !model.constants) return undefined;
      return SolutionPropertyPrediction.ready(
        MagomedovConductivity.waterPolynomial(
          temperatureK,
          pressureMPa,
          [{ a: salt.a, massPercent }],
          model.constants as never,
        ),
        'W/(m.K)',
        modelId,
        typeof model.basis?.ref === 'string' ? model.basis.ref : undefined,
      );
    }
    if (modelId === SOLUTION_DATA_MODEL.MOHAMAD_2022) {
      const model = SolutionDataStore.loadModelFile('thermalConductivity', modelId);
      const system = model ? SolutionDataCoverage.systemRow(model, solute) : undefined;
      if (!model || !system) return undefined;
      return SolutionPropertyPrediction.ready(
        MohamadConductivity.system(
          massPercent,
          temperatureK,
          pressureMPa,
          system,
          model,
          SolutionDataStore.loadModelFile(
            'thermalConductivity',
            SOLUTION_DATA_MODEL.MAGOMEDOV_1998,
          ),
        ),
        'W/(m.K)',
        modelId,
        typeof model.basis?.ref === 'string' ? model.basis.ref : undefined,
      );
    }
    if (modelId === SOLUTION_DATA_MODEL.WANG_ANDERKO_2012) {
      const model = SolutionDataStore.loadModelFile('thermalConductivity', modelId);
      if (!model || args.waterLambda === undefined) return undefined;
      return SolutionPropertyPrediction.ready(
        WangAnderkoConductivity.singleSalt(
          solute,
          massFraction,
          temperatureK,
          pressurePa / 1e5,
          args.waterLambda,
          model,
        ),
        'W/(m.K)',
        modelId,
        typeof model.basis?.ref === 'string' ? model.basis.ref : undefined,
      );
    }
    if (modelId === SOLUTION_DATA_MODEL.ASEYEV_METHODS) {
      const model = SolutionDataStore.loadModelFile('thermalConductivity', modelId);
      if (!model) return undefined;
      const group = SolutionDataCoverage.matchingTableGroup(
        model,
        solute,
        massPercent,
        temperatureC,
      );
      if (!group) return undefined;
      return SolutionPropertyPrediction.ready(
        AseyevThermalConductivity.solution(massFraction, temperatureC, group),
        'W/(m.K)',
        modelId,
        typeof model.basis?.ref === 'string' ? model.basis.ref : undefined,
      );
    }
    return undefined;
  }
}
