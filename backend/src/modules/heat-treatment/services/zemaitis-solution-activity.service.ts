import { Injectable } from '@nestjs/common';
import { ZEMAITIS_ACTIVITY } from '../constants/zemaitis-activity.constants';
import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../enums/property-range-flag.enum';
import { BromleyBCoefficients } from '../types/bromley-b-coefficients.type';
import { PitzerBetaCoefficients } from '../types/pitzer-beta-coefficients.type';
import { PropertyPrediction } from '../types/property-prediction.type';
import { SolutionPropertyCorrelation } from '../types/solution-property-correlation.type';
import { ValueBasis } from '../types/value-basis.type';
import { ZemaitisActivityEvaluation } from '../types/zemaitis-activity-evaluation.type';
import { BromleyActivity } from '../utils/bromley-activity';
import { ChenActivity } from '../utils/chen-activity';
import { ElectrolyteSalt } from '../utils/electrolyte-salt';
import { MeissnerActivity } from '../utils/meissner-activity';
import { PitzerActivity } from '../utils/pitzer-activity';
import { SolutionDataStore } from '../utils/solution-data-store';
import { SolutionMolality } from '../utils/solution-molality';

/**
 * Zemaitis γ± and a_w from compound-data → solution-data coefficients.
 * Prefer Pitzer, then Bromley, Meissner, Chen for the primary γ±.
 */
@Injectable()
export class ZemaitisSolutionActivityService {
  evaluate(
    solute: string,
    massFraction: number,
    temperatureK: number,
  ): ZemaitisActivityEvaluation[] {
    const molality = SolutionMolality.fromMassFraction(solute, massFraction);
    if (molality === undefined) return [];
    if (molality === 0) return [this.infiniteDilution('pitzer')];

    const temperatureC = temperatureK - ZEMAITIS_ACTIVITY.CHEN_APH_T0;
    const aPhi = ChenActivity.aPhi(temperatureK);
    const rows: ZemaitisActivityEvaluation[] = [];
    const pitzer = this.pitzer(solute, molality, temperatureK, aPhi);
    if (pitzer) rows.push(pitzer);
    const bromley = this.bromley(solute, molality, temperatureC);
    if (bromley) rows.push(bromley);
    const meissner = this.meissner(solute, molality, temperatureC);
    if (meissner) rows.push(meissner);
    const chen = this.chen(solute, molality, temperatureK);
    if (chen) rows.push(chen);
    return rows;
  }

  /** First successful γ± among Pitzer → Bromley → Meissner → Chen. */
  primaryMeanActivity(
    solute: string,
    massFraction: number,
    temperatureK: number,
  ): PropertyPrediction {
    const hit = this.evaluate(solute, massFraction, temperatureK).find(
      (row) => row.meanIonicActivityCoefficient.flag === PropertyRangeFlag.InRange,
    );
    return hit?.meanIonicActivityCoefficient
      ?? this.refused('No Zemaitis mean-activity model in range for this solute');
  }

  /** First successful a_w among Pitzer → Bromley. */
  primaryWaterActivity(
    solute: string,
    massFraction: number,
    temperatureK: number,
  ): PropertyPrediction {
    const hit = this.evaluate(solute, massFraction, temperatureK).find(
      (row) => row.waterActivity.flag === PropertyRangeFlag.InRange,
    );
    return hit?.waterActivity
      ?? this.refused('No Zemaitis water-activity model in range for this solute');
  }

  waterActivityValue(
    solute: string,
    massFraction: number,
    temperatureK: number,
  ): number | undefined {
    const prediction = this.primaryWaterActivity(solute, massFraction, temperatureK);
    return prediction.flag === PropertyRangeFlag.InRange
      && typeof prediction.value === 'number'
      ? prediction.value
      : undefined;
  }

  private pitzer(
    solute: string,
    molality: number,
    temperatureK: number,
    aPhi: number | undefined,
  ): ZemaitisActivityEvaluation | undefined {
    if (aPhi === undefined) return undefined;
    const row = SolutionDataStore.correlation(solute, 'pitzerBeta');
    if (!row || !SolutionDataStore.withinConcentration(row, molality)) return undefined;
    const chargeType = SolutionDataStore.chargeType(row) ?? '1-1';
    const stoich = ElectrolyteSalt.fromChargeType(chargeType);
    if (!stoich) return undefined;
    const gamma = PitzerActivity.meanActivityForSolute(
      solute,
      molality,
      aPhi,
      temperatureK,
    );
    let coefficients = row.coefficients as PitzerBetaCoefficients;
    if (temperatureK !== ZEMAITIS_ACTIVITY.REF_TEMPERATURE_K) {
      // Shifted γ± already applied inside meanActivityForSolute; osmotic uses 25 °C
      // coeffs only when the temperature matches the table (derivative path is γ±).
      coefficients = row.coefficients as PitzerBetaCoefficients;
    }
    const aw = chargeType === '1-1'
      ? PitzerActivity.waterActivity(molality, coefficients, stoich, aPhi, chargeType)
      : undefined;
    return this.pack('pitzer', gamma, aw, row);
  }

  private bromley(
    solute: string,
    molality: number,
    temperatureC: number,
  ): ZemaitisActivityEvaluation | undefined {
    const row = SolutionDataStore.correlation(solute, 'bromleyB');
    if (!row || !SolutionDataStore.hasConcentrationLimit(row)) return undefined;
    const chargeType = SolutionDataStore.chargeType(row);
    if (!chargeType) return undefined;
    const stoich = ElectrolyteSalt.fromChargeType(chargeType);
    if (!stoich) return undefined;
    const ionicStrength = ElectrolyteSalt.ionicStrength(molality, stoich);
    if (!SolutionDataStore.withinConcentration(row, ionicStrength)) return undefined;
    const gamma = BromleyActivity.meanActivityForSolute(solute, molality, temperatureC);
    const aw = BromleyActivity.waterActivity(
      molality,
      row.coefficients as BromleyBCoefficients,
      stoich,
      temperatureC,
    );
    return this.pack('bromley', gamma, aw, row);
  }

  private meissner(
    solute: string,
    molality: number,
    temperatureC: number,
  ): ZemaitisActivityEvaluation | undefined {
    const row = SolutionDataStore.correlation(solute, 'meissnerQ');
    if (!row || !SolutionDataStore.hasConcentrationLimit(row)) return undefined;
    const gamma = MeissnerActivity.meanActivityForSolute(solute, molality, temperatureC);
    return this.pack('meissner', gamma, undefined, row);
  }

  private chen(
    solute: string,
    molality: number,
    temperatureK: number,
  ): ZemaitisActivityEvaluation | undefined {
    const row = SolutionDataStore.correlation(solute, 'chenTau');
    if (!row || !SolutionDataStore.withinConcentration(row, molality)) return undefined;
    const gamma = ChenActivity.meanActivityForSolute(solute, molality, temperatureK);
    return this.pack('chen', gamma, undefined, row);
  }

  private pack(
    model: ZemaitisActivityEvaluation['model'],
    gamma: number | undefined,
    aw: number | undefined,
    row: SolutionPropertyCorrelation,
  ): ZemaitisActivityEvaluation {
    return {
      model,
      meanIonicActivityCoefficient: gamma !== undefined
        ? this.ready(gamma, '1', row, model)
        : this.refused(`Zemaitis ${model} γ± out of range`, row, model),
      waterActivity: aw !== undefined
        ? this.ready(aw, '1', row, model)
        : this.refused(`Zemaitis ${model} does not supply a_w here`, row, model),
    };
  }

  private infiniteDilution(
    model: ZemaitisActivityEvaluation['model'],
  ): ZemaitisActivityEvaluation {
    const base: PropertyPrediction = {
      flag: PropertyRangeFlag.InRange,
      value: 1,
      unit: '1',
      ref: 'Zemaitis1986',
      confidence: HeatTreatmentConfidence.Fitted,
      message: `model=${model}`,
      measuredNearby: null,
    };
    return {
      model,
      meanIonicActivityCoefficient: { ...base },
      waterActivity: { ...base },
    };
  }

  private ready(
    value: number,
    unit: string,
    correlation: SolutionPropertyCorrelation,
    model: string,
  ): PropertyPrediction {
    const basis = this.literature(correlation.basis);
    return {
      flag: PropertyRangeFlag.InRange,
      value,
      unit,
      ref: basis.ref,
      page: basis.page,
      confidence: correlation.confidence ?? HeatTreatmentConfidence.Fitted,
      message: `model=${model}`,
      measuredNearby: null,
    };
  }

  private refused(
    message: string,
    correlation?: SolutionPropertyCorrelation,
    model?: string,
  ): PropertyPrediction {
    const basis = correlation ? this.literature(correlation.basis) : {};
    return {
      flag: PropertyRangeFlag.Refused,
      value: null,
      ref: basis.ref,
      page: basis.page,
      message: model ? `${message} (model=${model})` : message,
      measuredNearby: null,
    };
  }

  private literature(basis: ValueBasis): { ref?: string; page?: number } {
    if ('ref' in basis) return { ref: basis.ref, page: basis.page };
    return {};
  }
}
