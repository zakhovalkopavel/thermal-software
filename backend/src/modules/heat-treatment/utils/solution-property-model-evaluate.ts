import { SolutionModelEvaluateArgs } from '../types/solution-model-evaluate-args.type';
import { PropertyPrediction } from '../types/property-prediction.type';
import { SolutionDensityModelEvaluate } from './solution-density-model-evaluate';
import { SolutionHeatCapacityModelEvaluate } from './solution-heat-capacity-model-evaluate';
import { SolutionSurfaceTensionModelEvaluate } from './solution-surface-tension-model-evaluate';
import { SolutionThermalConductivityModelEvaluate } from './solution-thermal-conductivity-model-evaluate';
import { SolutionViscosityModelEvaluate } from './solution-viscosity-model-evaluate';

export type { SolutionModelEvaluateArgs };

/**
 * Dispatches one solution-data model evaluation by property.
 */
export class SolutionPropertyModelEvaluate {
  static run(args: SolutionModelEvaluateArgs): PropertyPrediction | undefined {
    switch (args.property) {
      case 'density':
        return SolutionDensityModelEvaluate.run(args);
      case 'viscosity':
        return SolutionViscosityModelEvaluate.run(args);
      case 'thermalConductivity':
        return SolutionThermalConductivityModelEvaluate.run(args);
      case 'heatCapacity':
        return SolutionHeatCapacityModelEvaluate.run(args);
      case 'surfaceTension':
        return SolutionSurfaceTensionModelEvaluate.run(args);
      default:
        return undefined;
    }
  }
}
