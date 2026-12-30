import { Injectable } from '@nestjs/common';
import { SOLUTION_DATA_MODEL } from '../../heat-treatment/constants/solution-data-model.constants';
import { HeatTreatmentConfidence } from '../../heat-treatment/enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../../heat-treatment/enums/property-range-flag.enum';
import { WaterSaturationPressureService } from '../../heat-treatment/services/water-saturation-pressure.service';
import { PropertyPrediction } from '../../heat-treatment/types/property-prediction.type';
import { SolubilityBranch } from '../../heat-treatment/types/solubility-branch.type';
import { SolutionPropertyQuery } from '../../heat-treatment/types/solution-property-query.type';
import { CondeSolubility } from '../../heat-treatment/utils/conde-solubility';
import { CondeSolubilityBranch } from '../../heat-treatment/utils/conde-solubility-branch';
import { SolutionDataStore } from '../../heat-treatment/utils/solution-data-store';
import { AQUEOUS_DIAGRAM } from '../constants/aqueous-diagram.constants';
import { SolutionWindowState } from '../types/solution-window-state.type';
import { SolutionPrediction } from '../utils/solution-prediction';

/** Conde 2014 saturation and ice-limb freeze-out for LiCl and CaCl₂. */
@Injectable()
export class SolutionCondeSleService {
  constructor(private readonly water: WaterSaturationPressureService) {}

  saturation(solute: string, temperatureK: number): PropertyPrediction {
    const hit = this.saturationHit(solute, temperatureK);
    if (!hit) {
      return SolutionPrediction.refused('No crystallization root inside a registered solubility branch');
    }
    return {
      flag: PropertyRangeFlag.InRange,
      value: hit.massFraction,
      unit: '1',
      ref: hit.ref,
      page: hit.page,
      confidence: HeatTreatmentConfidence.Fitted,
      measuredNearby: null,
    };
  }

  freezeOut(solute: string, temperatureK: number): PropertyPrediction {
    const massFraction = this.freezeOutValue(solute, temperatureK);
    if (massFraction === undefined) {
      return SolutionPrediction.refused('No Conde ice-limb freeze-out root at this temperature');
    }
    const ice = this.branches(solute).find((branch) => branch.ice);
    return SolutionPrediction.ready(massFraction, '1', {
      ref: ice?.ref,
      page: ice?.page,
      confidence: HeatTreatmentConfidence.Fitted,
    });
  }

  saturationValue(solute: string, temperatureK: number): number | undefined {
    return this.saturationHit(solute, temperatureK)?.massFraction;
  }

  window(query: SolutionPropertyQuery): SolutionWindowState {
    const sat = this.saturationValue(query.solute, query.temperatureK);
    if (sat !== undefined && query.massFraction > sat + AQUEOUS_DIAGRAM.WINDOW_W_SLACK) {
      return { inside: false, reason: 'Mass fraction is above the salt-saturation limit' };
    }
    const freeze = this.freezeOutValue(query.solute, query.temperatureK);
    if (freeze !== undefined && query.massFraction + AQUEOUS_DIAGRAM.WINDOW_W_SLACK < freeze) {
      return { inside: false, reason: 'Mass fraction is below the ice freeze-out limit' };
    }
    return { inside: true };
  }

  private saturationHit(solute: string, temperatureK: number) {
    const tc = this.water.criticalTemperature();
    if (tc === undefined || !this.waterTemperatureAllowed(temperatureK)) return undefined;
    const branches = this.branches(solute);
    if (branches.length === 0) return undefined;
    return CondeSolubility.crystallization(temperatureK, tc, branches);
  }

  private freezeOutValue(solute: string, temperatureK: number): number | undefined {
    if (temperatureK >= AQUEOUS_DIAGRAM.ZERO_CELSIUS_K) return undefined;
    const tc = this.water.criticalTemperature();
    if (tc === undefined || !(temperatureK > 0) || !(temperatureK < tc)) return undefined;
    return CondeSolubility.freezeOut(temperatureK, tc, this.branches(solute))?.massFraction;
  }

  private branches(solute: string): SolubilityBranch[] {
    return SolutionDataStore.correlations(
      solute,
      'solubilityBoundary',
      SOLUTION_DATA_MODEL.CONDE_2014,
    )
      .map((row) => CondeSolubilityBranch.fromCorrelation(row))
      .filter((row): row is SolubilityBranch => row !== undefined);
  }

  private waterTemperatureAllowed(temperatureK: number): boolean {
    const probe = this.water.saturationPressure(temperatureK);
    return probe.validity.inRange && Number.isFinite(probe.value);
  }
}
