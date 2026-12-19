import { BadRequestException, Injectable } from '@nestjs/common';
import { PropertyRangeFlag } from '../../heat-treatment/enums/property-range-flag.enum';
import { PropertyPrediction } from '../../heat-treatment/types/property-prediction.type';
import { SOLUTION_MIXTURE } from '../constants/solution-mixture.constants';
import { SolutionMixtureQuery } from '../types/solution-mixture-query.type';
import { SolutionMixtureResult } from '../types/solution-mixture-result.type';
import { SolutionMixtureMeasurements } from '../utils/solution-mixture-measurements';
import { SolutionMixtureTransport } from '../utils/solution-mixture-transport';
import { SolutionSaltCatalog } from '../utils/solution-salt-catalog';

/**
 * Two-or-more salt solutions. Measured mixture tables win; otherwise
 * Laliberté 2009 density / viscosity / heat capacity and Magomedov or
 * Mohamad thermal conductivity when every salt is covered.
 */
@Injectable()
export class SolutionMixturePropertyService {
  predict(query: SolutionMixtureQuery): SolutionMixtureResult {
    this.assertQuery(query);
    const massFraction = query.components.reduce((sum, row) => sum + row.massFraction, 0);
    const measured = (property: string) => SolutionMixtureMeasurements.complete(
      property,
      query.components,
      query.temperatureK,
      query.pressurePa,
    );
    return {
      components: query.components,
      massFraction,
      temperatureK: query.temperatureK,
      pressurePa: query.pressurePa,
      waterActivity: measured('waterActivity'),
      meanIonicActivityCoefficient: this.refused('Mean ionic activity is single-salt'),
      boilingTemperature: this.refused('Boiling point is single-salt'),
      saturationConcentration: this.refused('Saturation is single-salt'),
      boilingSaturation: this.refused('Boiling saturation is single-salt'),
      density: SolutionMixtureTransport.density(query, measured('density')),
      viscosity: SolutionMixtureTransport.viscosity(query, measured('viscosity')),
      thermalConductivity: SolutionMixtureTransport.thermalConductivity(
        query,
        measured('thermalConductivity'),
      ),
      heatCapacity: SolutionMixtureTransport.heatCapacity(query, measured('heatCapacity')),
      surfaceTension: measured('surfaceTension'),
    };
  }

  private assertQuery(query: SolutionMixtureQuery): void {
    if (query.components.length < SOLUTION_MIXTURE.MIN_COMPONENTS) {
      throw new BadRequestException('A mixture needs at least two salts');
    }
    const seen = new Set<string>();
    let total = 0;
    for (const component of query.components) {
      if (!SolutionSaltCatalog.has(component.solute)) {
        throw new BadRequestException(
          `Salt ${component.solute} is not in the solution salt catalogue`,
        );
      }
      if (seen.has(component.solute)) {
        throw new BadRequestException(`Salt ${component.solute} is listed twice`);
      }
      if (!(component.massFraction > 0)) {
        throw new BadRequestException(`Mass fraction of ${component.solute} must be positive`);
      }
      seen.add(component.solute);
      total += component.massFraction;
    }
    if (!(total < 1)) {
      throw new BadRequestException('Salt mass fractions must sum to less than 1');
    }
  }

  private refused(message: string): PropertyPrediction {
    return { flag: PropertyRangeFlag.Refused, value: null, message, measuredNearby: null };
  }
}
