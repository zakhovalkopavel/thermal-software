import { Injectable } from '@nestjs/common';
import { PropertyRangeFlag } from '../../heat-treatment/enums/property-range-flag.enum';
import { SolutionSinglePropertyService } from '../../heat-treatment/services/solution-single-property.service';
import { SolutionSelectablePropertyId } from '../../heat-treatment/enums/solution-selectable-property.enum';
import { AQUEOUS_DIAGRAM } from '../constants/aqueous-diagram.constants';
import { densityExpansion } from '../utils/density-expansion.util';

/**
 * Volumetric expansion β from the solution density model at fixed mass fraction.
 * The density evaluator is called here; it is not passed into the formula util.
 */
@Injectable()
export class SolutionExpansionService {
  constructor(private readonly single: SolutionSinglePropertyService) {}

  beta(
    solute: string,
    massFraction: number,
    temperatureK: number,
    pressurePa: number,
  ): number | undefined {
    const rho = this.density(solute, massFraction, temperatureK, pressurePa);
    if (rho === undefined) return undefined;
    const primary = this.betaAtStep(
      solute, massFraction, temperatureK, pressurePa, rho, AQUEOUS_DIAGRAM.BETA_DELTA_T_K,
    );
    if (primary !== undefined) return this.accept(primary, solute, massFraction, temperatureK, pressurePa);
    const fallback = this.betaAtStep(
      solute, massFraction, temperatureK, pressurePa, rho, AQUEOUS_DIAGRAM.BETA_DELTA_T_FALLBACK_K,
    );
    if (fallback === undefined) return undefined;
    return this.accept(fallback, solute, massFraction, temperatureK, pressurePa);
  }

  density(
    solute: string,
    massFraction: number,
    temperatureK: number,
    pressurePa: number,
  ): number | undefined {
    const result = this.single.evaluate(SolutionSelectablePropertyId.Density, {
      solute, massFraction, temperatureK, pressurePa,
    }).result;
    if (result.flag === PropertyRangeFlag.Refused || result.value === null) return undefined;
    return result.value;
  }

  private betaAtStep(
    solute: string,
    massFraction: number,
    temperatureK: number,
    pressurePa: number,
    rho: number,
    deltaT: number,
  ): number | undefined {
    const plus = this.density(solute, massFraction, temperatureK + deltaT, pressurePa);
    const minus = this.density(solute, massFraction, temperatureK - deltaT, pressurePa);
    if (plus === undefined || minus === undefined) return undefined;
    return densityExpansion(rho, plus, minus, deltaT);
  }

  private accept(
    beta: number,
    solute: string,
    massFraction: number,
    temperatureK: number,
    pressurePa: number,
  ): number | undefined {
    if (!Number.isFinite(beta)) return undefined;
    if (beta > 0) return beta;
    const plus = this.density(
      solute, massFraction, temperatureK + AQUEOUS_DIAGRAM.BETA_DELTA_T_FALLBACK_K, pressurePa,
    );
    const minus = this.density(
      solute, massFraction, temperatureK - AQUEOUS_DIAGRAM.BETA_DELTA_T_FALLBACK_K, pressurePa,
    );
    if (plus === undefined || minus === undefined) return undefined;
    return plus > minus ? beta : undefined;
  }
}
