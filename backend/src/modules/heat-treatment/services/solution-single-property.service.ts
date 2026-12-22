import { BadRequestException, Injectable } from '@nestjs/common';
import { SOLUTION_DATA_MODEL } from '../constants/solution-data-model.constants';
import { SOLUTION_PROPERTY_MODELS } from '../constants/solution-property-models.constants';
import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../enums/property-range-flag.enum';
import { SolutionSelectablePropertyId } from '../enums/solution-selectable-property.enum';
import { PropertyPrediction } from '../types/property-prediction.type';
import { SolutionModelEvaluateArgs } from '../types/solution-model-evaluate-args.type';
import { SolutionSelectableProperty } from '../types/solution-selectable-property.type';
import { SolutionSinglePropertyQuery } from '../types/solution-single-property-query.type';
import { SolutionSinglePropertyResult } from '../types/solution-single-property-result.type';
import { AseyevMethodsDataset } from '../utils/aseyev-methods-dataset';
import { AseyevSurfaceTension } from '../utils/aseyev-surface-tension';
import { CondeRelativePressure } from '../utils/conde-relative-pressure';
import { SolutionDataCoverage } from '../utils/solution-data-coverage';
import { SolutionDataStore } from '../utils/solution-data-store';
import { SolutionMeasurements } from '../utils/solution-measurements';
import { SolutionPropertyModelEvaluate } from '../utils/solution-property-model-evaluate';
import { WaterLiquidTransportService } from './water-liquid-transport.service';
import { WaterSaturationPressureService } from './water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from './zemaitis-solution-activity.service';

/**
 * Per-property solution evaluation with optional model selection.
 * Unspecified model → first ranked model that covers the solute and succeeds.
 * Specified model that cannot run → HTTP 400.
 */
@Injectable()
export class SolutionSinglePropertyService {
  constructor(
    private readonly water: WaterSaturationPressureService,
    private readonly waterTransport: WaterLiquidTransportService,
    private readonly zemaitis: ZemaitisSolutionActivityService,
  ) {}

  evaluate(
    property: SolutionSelectablePropertyId,
    query: SolutionSinglePropertyQuery,
  ): SolutionSinglePropertyResult {
    if (
      property === SolutionSelectablePropertyId.WaterActivity
      || property === SolutionSelectablePropertyId.MeanIonicActivityCoefficient
    ) {
      return this.activity(property, query);
    }
    const key = property as SolutionSelectableProperty;
    const ranked = SOLUTION_PROPERTY_MODELS[key];
    const available = SolutionDataCoverage.coveringModels(query.solute, property, ranked);
    if (query.model) {
      return this.forced(property, query, available, query.model);
    }
    for (const modelId of ranked) {
      if (!SolutionDataCoverage.covers(query.solute, property, modelId)) continue;
      const hit = SolutionPropertyModelEvaluate.run(this.args(property, modelId, query));
      if (hit) return this.pack(property, query, available, modelId, hit);
    }
    return this.pack(property, query, available, undefined, {
      flag: PropertyRangeFlag.Refused,
      value: null,
      message: `No model produced an in-range ${property} for ${query.solute}`,
      measuredNearby: null,
    });
  }

  private forced(
    property: string,
    query: SolutionSinglePropertyQuery,
    available: string[],
    modelId: string,
  ): SolutionSinglePropertyResult {
    if (!SolutionDataCoverage.covers(query.solute, property, modelId)) {
      throw new BadRequestException(
        `Model ${modelId} is not available for ${property} of ${query.solute}`,
      );
    }
    const hit = SolutionPropertyModelEvaluate.run(this.args(property, modelId, query));
    if (!hit) {
      throw new BadRequestException(
        `Model ${modelId} cannot evaluate ${property} for ${query.solute} at the given state`,
      );
    }
    return this.pack(property, query, available, modelId, hit);
  }

  private activity(
    property: SolutionSelectablePropertyId,
    query: SolutionSinglePropertyQuery,
  ): SolutionSinglePropertyResult {
    const key = property === SolutionSelectablePropertyId.WaterActivity
      ? 'waterActivity'
      : 'meanIonicActivityCoefficient';
    const ranked = SOLUTION_PROPERTY_MODELS[key];
    const available: string[] = [...ranked];
    const models = query.model ? [query.model] : available;
    if (query.model && !available.includes(query.model)) {
      throw new BadRequestException(
        `Model ${query.model} is not available for ${property} of ${query.solute}`,
      );
    }
    for (const modelId of models) {
      const hit = this.activityHit(property, modelId, query);
      if (hit?.flag === PropertyRangeFlag.InRange) {
        return this.pack(property, query, available, modelId, {
          ...hit,
          message: hit.message ?? `model=${modelId}`,
        });
      }
      if (query.model) {
        throw new BadRequestException(
          `Model ${modelId} cannot evaluate ${property} for ${query.solute} at the given state`,
        );
      }
    }
    return this.pack(property, query, available, undefined, {
      flag: PropertyRangeFlag.Refused,
      value: null,
      message: `No model produced an in-range ${property} for ${query.solute}`,
      measuredNearby: null,
    });
  }

  private activityHit(
    property: SolutionSelectablePropertyId,
    modelId: string,
    query: SolutionSinglePropertyQuery,
  ): PropertyPrediction | undefined {
    if (property === SolutionSelectablePropertyId.MeanIonicActivityCoefficient) {
      if (modelId !== SOLUTION_DATA_MODEL.ZEMAITIS_1986) return undefined;
      return this.zemaitis.primaryMeanActivity(
        query.solute,
        query.massFraction,
        query.temperatureK,
      );
    }
    if (modelId === SOLUTION_DATA_MODEL.CONDE_2014) {
      return this.condeWaterActivity(query);
    }
    if (modelId === SOLUTION_DATA_MODEL.ZEMAITIS_1986) {
      return this.zemaitis.primaryWaterActivity(
        query.solute,
        query.massFraction,
        query.temperatureK,
      );
    }
    return undefined;
  }

  private condeWaterActivity(query: SolutionSinglePropertyQuery): PropertyPrediction {
    const correlation = SolutionDataStore.correlation(
      query.solute,
      'waterActivity',
      SOLUTION_DATA_MODEL.CONDE_2014,
    );
    const pi = correlation?.coefficients.pi;
    const tc = this.water.criticalTemperature();
    if (!correlation || !Array.isArray(pi) || tc === undefined) {
      return {
        flag: PropertyRangeFlag.Refused,
        value: null,
        message: 'No Conde water-activity model',
        measuredNearby: null,
      };
    }
    if (
      query.massFraction < correlation.validRange.concentrationMin
      || query.massFraction >= correlation.validRange.concentrationMax
    ) {
      return {
        flag: PropertyRangeFlag.Refused,
        value: null,
        message: 'Outside Conde concentration range',
        measuredNearby: null,
      };
    }
    const value = CondeRelativePressure.activity(
      query.massFraction,
      query.temperatureK / tc,
      pi,
    );
    if (!Number.isFinite(value) || value <= 0 || value > 1) {
      return {
        flag: PropertyRangeFlag.Refused,
        value: null,
        message: 'Activity left (0, 1]',
        measuredNearby: null,
      };
    }
    return {
      flag: PropertyRangeFlag.InRange,
      value,
      unit: '1',
      ref: 'ref' in correlation.basis ? correlation.basis.ref : undefined,
      message: `model=${SOLUTION_DATA_MODEL.CONDE_2014}`,
      measuredNearby: null,
    };
  }

  private args(
    property: string,
    modelId: string,
    query: SolutionSinglePropertyQuery,
  ): SolutionModelEvaluateArgs {
    const mean = this.zemaitis.primaryMeanActivity(
      query.solute,
      query.massFraction,
      query.temperatureK,
    );
    const pitzer = SolutionDataStore.correlation(
      query.solute,
      'pitzerBeta',
      SOLUTION_DATA_MODEL.ZEMAITIS_1986,
    );
    const bromley = SolutionDataStore.correlation(
      query.solute,
      'bromleyB',
      SOLUTION_DATA_MODEL.ZEMAITIS_1986,
    );
    return {
      solute: query.solute,
      property,
      modelId,
      massFraction: query.massFraction,
      temperatureK: query.temperatureK,
      pressurePa: query.pressurePa,
      waterLambda: this.waterTransport.thermalConductivity(query.temperatureK),
      waterSigma: this.waterSigma(query.temperatureK),
      waterActivity: this.zemaitis.waterActivityValue(
        query.solute,
        query.massFraction,
        query.temperatureK,
      ),
      meanActivity: mean.flag === PropertyRangeFlag.InRange
        && typeof mean.value === 'number'
        ? mean.value
        : undefined,
      chargeType: pitzer || bromley
        ? SolutionDataStore.chargeType(pitzer ?? bromley!)
        : undefined,
      criticalTemperatureK: this.water.criticalTemperature(),
    };
  }

  private waterSigma(temperatureK: number): number | undefined {
    const coeffs = AseyevMethodsDataset.readSurfaceTension();
    if (!coeffs) return undefined;
    return AseyevSurfaceTension.water(temperatureK, {
      B: coeffs.constants.B,
      b: coeffs.constants.b,
      mu: coeffs.constants.mu,
      criticalTemperatureK: coeffs.constants.Tc,
    });
  }

  private pack(
    property: string,
    query: SolutionSinglePropertyQuery,
    availableModels: string[],
    model: string | undefined,
    result: PropertyPrediction,
  ): SolutionSinglePropertyResult {
    const completed = SolutionMeasurements.complete(
      property,
      query,
      result,
      query.model === undefined && query.preferMeasured !== false,
    );
    const measured = completed.confidence === HeatTreatmentConfidence.Measured
      && completed.message === 'measured';
    return {
      solute: query.solute,
      massFraction: query.massFraction,
      temperatureK: query.temperatureK,
      pressurePa: query.pressurePa,
      property,
      model: measured ? undefined : model,
      availableModels,
      result: completed,
    };
  }
}
