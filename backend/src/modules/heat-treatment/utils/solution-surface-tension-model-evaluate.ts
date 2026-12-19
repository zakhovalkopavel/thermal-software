import { SOLUTION_DATA_MODEL } from '../constants/solution-data-model.constants';
import { SolutionModelEvaluateArgs } from '../types/solution-model-evaluate-args.type';
import { PropertyPrediction } from '../types/property-prediction.type';
import { AseyevMethodsDataset } from './aseyev-methods-dataset';
import { AseyevSurfaceTension } from './aseyev-surface-tension';
import { CondeTransport } from './conde-transport';
import { ElectrolyteMeanActivity } from './electrolyte-mean-activity';
import { LiLuSurfaceTension } from './li-lu-surface-tension';
import { MatubayasiSurfaceTension } from './matubayasi-surface-tension';
import { SolutionDataCoverage } from './solution-data-coverage';
import { SolutionDataStore } from './solution-data-store';
import { SolutionMolality } from './solution-molality';
import { SolutionPropertyPrediction } from './solution-property-prediction';

/** Surface-tension evaluators for each registered solution-data model. */
export class SolutionSurfaceTensionModelEvaluate {
  static run(args: SolutionModelEvaluateArgs): PropertyPrediction | undefined {
    const { solute, modelId, massFraction, temperatureK } = args;
    if (modelId === SOLUTION_DATA_MODEL.CONDE_2014) {
      return SolutionSurfaceTensionModelEvaluate.conde(args);
    }
    if (modelId === SOLUTION_DATA_MODEL.LILU_2001) {
      const model = SolutionDataStore.loadModelFile('surfaceTension', modelId);
      const salt = model ? SolutionDataCoverage.saltRow(model, solute) : undefined;
      if (!model || !salt || args.waterSigma === undefined || args.meanActivity === undefined) {
        return undefined;
      }
      if (typeof salt.gammaInfinity !== 'number' || typeof salt.k !== 'number') return undefined;
      const molality = SolutionMolality.fromMassFraction(solute, massFraction);
      if (molality === undefined || !args.chargeType) return undefined;
      const activity = ElectrolyteMeanActivity.fromMolality(
        args.meanActivity,
        molality,
        args.chargeType,
      );
      if (activity === undefined) return undefined;
      return SolutionPropertyPrediction.ready(
        LiLuSurfaceTension.single(args.waterSigma, temperatureK, {
          gammaInfinity: salt.gammaInfinity,
          k: salt.k,
          activity,
        }),
        'N/m',
        modelId,
        typeof model.basis?.ref === 'string' ? model.basis.ref : undefined,
      );
    }
    if (modelId === SOLUTION_DATA_MODEL.MATUBAYASI_2013) {
      const model = SolutionDataStore.loadModelFile('surfaceTension', modelId);
      if (!model) return undefined;
      const groups = SolutionDataCoverage.tableGroups(model, solute);
      const molality = SolutionMolality.fromMassFraction(solute, massFraction);
      if (!groups.length || molality === undefined) return undefined;
      return SolutionPropertyPrediction.ready(
        MatubayasiSurfaceTension.solution(molality, temperatureK, groups[0], model),
        'N/m',
        modelId,
        typeof model.basis?.ref === 'string' ? model.basis.ref : undefined,
      );
    }
    if (modelId === SOLUTION_DATA_MODEL.ASEYEV_METHODS) {
      const coeffs = AseyevMethodsDataset.readSurfaceTension();
      if (!coeffs || args.waterActivity === undefined) return undefined;
      const water = AseyevSurfaceTension.water(temperatureK, {
        B: coeffs.constants.B,
        b: coeffs.constants.b,
        mu: coeffs.constants.mu,
        criticalTemperatureK: coeffs.constants.Tc,
      });
      if (water === undefined) return undefined;
      return SolutionPropertyPrediction.ready(
        AseyevSurfaceTension.solution(water, args.waterActivity, coeffs.constants.factor),
        'N/m',
        modelId,
        coeffs.basis.ref,
      );
    }
    return undefined;
  }

  private static conde(args: SolutionModelEvaluateArgs): PropertyPrediction | undefined {
    const correlation = SolutionDataStore.correlation(
      args.solute,
      'surfaceTension',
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
      CondeTransport.surfaceTension(args.massFraction, args.temperatureK / tc, correlation),
      'N/m',
      SOLUTION_DATA_MODEL.CONDE_2014,
      SolutionPropertyPrediction.correlationRef(correlation),
    );
  }
}
