import { Injectable } from '@nestjs/common';
import { SOLUTION_DATA_MODEL } from '../constants/solution-data-model.constants';
import { SOLUTION_PROPERTY } from '../constants/solution-property.constants';
import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../enums/property-range-flag.enum';
import { SolutionSelectablePropertyId } from '../enums/solution-selectable-property.enum';
import { PropertyPrediction } from '../types/property-prediction.type';
import { SolutionPropertyCorrelation } from '../types/solution-property-correlation.type';
import { SolutionPropertyQuery } from '../types/solution-property-query.type';
import { SolutionPropertyResult } from '../types/solution-property-result.type';
import { ValueBasis } from '../types/value-basis.type';
import { CondeRelativePressure } from '../utils/conde-relative-pressure';
import { SolutionDataStore } from '../utils/solution-data-store';
import { SolutionMeasurements } from '../utils/solution-measurements';
import { SolutionBoilingSleService } from '../../solutions/services/solution-boiling-sle.service';
import { SolutionSinglePropertyService } from './solution-single-property.service';
import { WaterSaturationPressureService } from './water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from './zemaitis-solution-activity.service';

/**
 * Assembles activity, boiling/SLE limits, and transport for one solution state.
 * Boiling, saturation, and freeze-out come from SolutionBoilingSleService.
 */
@Injectable()
export class SolutionPropertyService {
  constructor(
    private readonly water: WaterSaturationPressureService,
    private readonly zemaitis: ZemaitisSolutionActivityService,
    private readonly single: SolutionSinglePropertyService,
    private readonly sle: SolutionBoilingSleService,
  ) {}

  predict(query: SolutionPropertyQuery): SolutionPropertyResult {
    const { solute, massFraction, temperatureK, pressurePa } = query;
    const window = this.sle.window(query);
    const condeActivity = this.condeActivity(solute, massFraction, temperatureK);
    const zemaitisActivity = this.zemaitis.primaryWaterActivity(
      solute,
      massFraction,
      temperatureK,
    );
    const waterActivity = condeActivity.flag === PropertyRangeFlag.InRange
      ? condeActivity
      : zemaitisActivity;
    const outside = window.inside
      ? undefined
      : this.refused(window.reason ?? 'Outside the homogeneous liquid window');
    const preferMeasured = query.preferMeasured !== false;
    const span = this.sle.liquidSpan(solute, massFraction, pressurePa);
    return {
      solute,
      massFraction,
      temperatureK,
      pressurePa,
      liquidTmin_K: span.Tmin_K,
      liquidTmax_K: span.Tmax_K,
      waterActivity: outside ?? SolutionMeasurements.complete(
        'waterActivity',
        query,
        waterActivity,
        preferMeasured,
      ),
      meanIonicActivityCoefficient: outside ?? SolutionMeasurements.complete(
        'meanIonicActivityCoefficient',
        query,
        this.zemaitis.primaryMeanActivity(solute, massFraction, temperatureK),
        preferMeasured,
      ),
      boilingTemperature: SolutionMeasurements.complete(
        'boilingTemperature',
        query,
        this.sle.boiling(solute, massFraction, pressurePa),
        false,
      ),
      freezeOutConcentration: SolutionMeasurements.complete(
        'freezeOutConcentration',
        query,
        this.sle.freezeOut(solute, temperatureK),
        false,
      ),
      saturationConcentration: SolutionMeasurements.complete(
        'saturationConcentration',
        query,
        this.sle.saturation(solute, temperatureK),
        false,
      ),
      boilingSaturation: SolutionMeasurements.complete(
        'boilingSaturation',
        query,
        this.sle.boilingSaturation(solute, pressurePa),
        false,
      ),
      density: outside ?? this.singleField(SolutionSelectablePropertyId.Density, query),
      viscosity: outside ?? this.singleField(SolutionSelectablePropertyId.Viscosity, query),
      thermalConductivity: outside ?? this.singleField(
        SolutionSelectablePropertyId.ThermalConductivity,
        query,
      ),
      heatCapacity: outside ?? this.singleField(SolutionSelectablePropertyId.HeatCapacity, query),
      surfaceTension: outside ?? this.singleField(SolutionSelectablePropertyId.SurfaceTension, query),
    };
  }

  private singleField(
    property: SolutionSelectablePropertyId,
    query: SolutionPropertyQuery,
  ): PropertyPrediction {
    return this.single.evaluate(property, query).result;
  }

  private condeActivity(solute: string, xi: number, temperatureK: number): PropertyPrediction {
    const correlation = this.correlation(solute, 'waterActivity');
    const pi = correlation?.coefficients.pi;
    const tc = this.water.criticalTemperature();
    if (!correlation || !Array.isArray(pi) || tc === undefined) {
      return this.refused('No registered Conde water-activity model');
    }
    if (!this.concentrationAllowed(correlation, xi) || !this.waterTemperatureAllowed(temperatureK)) {
      return this.refused('Outside the registered concentration or water-temperature range', correlation);
    }
    const value = CondeRelativePressure.activity(xi, temperatureK / tc, pi);
    if (!Number.isFinite(value) || value <= 0 || value > 1) {
      return this.refused('Activity left the physical interval (0, 1]', correlation);
    }
    return this.ready(value, '1', correlation, 'conde');
  }

  private correlation(solute: string, property: string): SolutionPropertyCorrelation | undefined {
    return SolutionDataStore.correlation(
      solute,
      property,
      SOLUTION_DATA_MODEL.CONDE_2014,
    );
  }

  private concentrationAllowed(correlation: SolutionPropertyCorrelation, xi: number): boolean {
    return xi >= correlation.validRange.concentrationMin
      && xi < correlation.validRange.concentrationMax
      && xi < SOLUTION_PROPERTY.MASS_FRACTION_OPEN_MAX;
  }

  private waterTemperatureAllowed(temperatureK: number): boolean {
    const probe = this.water.saturationPressure(temperatureK);
    return probe.validity.inRange && Number.isFinite(probe.value);
  }

  private ready(
    value: number,
    unit: string,
    correlation: SolutionPropertyCorrelation | undefined,
    model?: string,
  ): PropertyPrediction {
    const basis = correlation ? SolutionPropertyService.literature(correlation.basis) : {};
    return {
      flag: PropertyRangeFlag.InRange,
      value,
      unit,
      ref: basis.ref,
      page: basis.page,
      confidence: correlation?.confidence ?? HeatTreatmentConfidence.Fitted,
      message: model ? `model=${model}` : undefined,
      measuredNearby: null,
    };
  }

  private refused(
    message: string,
    correlation?: SolutionPropertyCorrelation,
  ): PropertyPrediction {
    const basis = correlation ? SolutionPropertyService.literature(correlation.basis) : {};
    return {
      flag: PropertyRangeFlag.Refused,
      value: null,
      ref: basis.ref,
      page: basis.page,
      message,
      measuredNearby: null,
    };
  }

  private static literature(basis: ValueBasis): { ref?: string; page?: number } {
    if ('ref' in basis) return { ref: basis.ref, page: basis.page };
    return {};
  }
}
