import { Injectable } from '@nestjs/common';
import { brentq } from '../../../common/utils/root-finding';
import { SOLUTION_DATA_MODEL } from '../constants/solution-data-model.constants';
import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../enums/property-range-flag.enum';
import { SOLUTION_PROPERTY } from '../constants/solution-property.constants';
import { PropertyPrediction } from '../types/property-prediction.type';
import { SolubilityBranch } from '../types/solubility-branch.type';
import { SolutionPropertyCorrelation } from '../types/solution-property-correlation.type';
import { SolutionPropertyQuery } from '../types/solution-property-query.type';
import { SolutionPropertyResult } from '../types/solution-property-result.type';
import { ValueBasis } from '../types/value-basis.type';
import { SolutionSelectablePropertyId } from '../enums/solution-selectable-property.enum';
import { CondeRelativePressure } from '../utils/conde-relative-pressure';
import { CondeSolubility } from '../utils/conde-solubility';
import { CondeSolubilityBranch } from '../utils/conde-solubility-branch';
import { SolutionDataStore } from '../utils/solution-data-store';
import { SolutionMeasurements } from '../utils/solution-measurements';
import { SolutionSinglePropertyService } from './solution-single-property.service';
import { WaterSaturationPressureService } from './water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from './zemaitis-solution-activity.service';

/**
 * Activity → boiling point → saturation → transport.
 * Conde when registered; Zemaitis γ± / a_w from compound-data → solution-data.
 * Transport fields use ranked multi-model evaluation.
 */
@Injectable()
export class SolutionPropertyService {
  constructor(
    private readonly water: WaterSaturationPressureService,
    private readonly zemaitis: ZemaitisSolutionActivityService,
    private readonly single: SolutionSinglePropertyService,
  ) {}

  predict(query: SolutionPropertyQuery): SolutionPropertyResult {
    const { solute, massFraction, temperatureK, pressurePa } = query;
    const condeActivity = this.condeActivity(solute, massFraction, temperatureK);
    const zemaitisActivity = this.zemaitis.primaryWaterActivity(
      solute,
      massFraction,
      temperatureK,
    );
    const waterActivity = condeActivity.flag === PropertyRangeFlag.InRange
      ? condeActivity
      : zemaitisActivity;
    return {
      solute,
      massFraction,
      temperatureK,
      pressurePa,
      waterActivity: SolutionMeasurements.complete(
        'waterActivity',
        query,
        waterActivity,
        true,
      ),
      meanIonicActivityCoefficient: SolutionMeasurements.complete(
        'meanIonicActivityCoefficient',
        query,
        this.zemaitis.primaryMeanActivity(solute, massFraction, temperatureK),
        true,
      ),
      boilingTemperature: SolutionMeasurements.complete(
        'boilingTemperature',
        query,
        this.boiling(solute, massFraction, pressurePa),
        false,
      ),
      saturationConcentration: SolutionMeasurements.complete(
        'saturationConcentration',
        query,
        this.saturation(solute, temperatureK),
        false,
      ),
      boilingSaturation: SolutionMeasurements.complete(
        'boilingSaturation',
        query,
        this.boilingSaturation(solute, pressurePa),
        false,
      ),
      density: this.singleField(SolutionSelectablePropertyId.Density, query),
      viscosity: this.singleField(SolutionSelectablePropertyId.Viscosity, query),
      thermalConductivity: this.singleField(
        SolutionSelectablePropertyId.ThermalConductivity,
        query,
      ),
      heatCapacity: this.singleField(SolutionSelectablePropertyId.HeatCapacity, query),
      surfaceTension: this.singleField(SolutionSelectablePropertyId.SurfaceTension, query),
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

  private boiling(solute: string, xi: number, pressurePa: number): PropertyPrediction {
    const temperature = this.boilingTemperature(solute, xi, pressurePa);
    if (temperature === undefined) {
      return this.refused('No boiling root inside the registered water-pressure range');
    }
    const correlation = this.correlation(solute, 'waterActivity');
    return this.ready(temperature, 'K', correlation);
  }

  private saturation(solute: string, temperatureK: number): PropertyPrediction {
    const hit = this.saturationHit(solute, temperatureK);
    if (!hit) return this.refused('No crystallization root inside a registered solubility branch');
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

  private boilingSaturation(solute: string, pressurePa: number): PropertyPrediction {
    const hi = SOLUTION_PROPERTY.MASS_FRACTION_OPEN_MAX;
    const residual = (xi: number): number => {
      const temperature = this.boilingTemperature(solute, xi, pressurePa);
      if (temperature === undefined) return Number.NaN;
      const hit = this.saturationHit(solute, temperature);
      if (!hit) return Number.NaN;
      return hit.massFraction - xi;
    };
    const root = this.signChangeRoot(residual, 1e-4, hi);
    if (root === undefined) {
      return this.refused('No saturation-at-boiling root; the solution crystallises before it boils');
    }
    const correlation = this.correlation(solute, 'waterActivity');
    return this.ready(root, '1', correlation);
  }

  private boilingTemperature(
    solute: string,
    xi: number,
    pressurePa: number,
  ): number | undefined {
    const tc = this.water.criticalTemperature();
    if (tc === undefined || !(pressurePa > 0)) return undefined;
    const conde = this.correlation(solute, 'waterActivity');
    const pi = conde?.coefficients.pi;
    const useConde = !!conde && Array.isArray(pi) && this.concentrationAllowed(conde, xi);
    if (!useConde) {
      // Zemaitis a_w path: still require a finite activity at mid-window probe
      const probe = this.zemaitis.waterActivityValue(solute, xi, tc * 0.5);
      if (probe === undefined) return undefined;
    }
    const psat = this.water.saturationPressure(tc * 0.5);
    const lo = psat.validity.min;
    const hi = psat.validity.max;
    if (lo === null || hi === null || !(hi > lo)) return undefined;
    const residual = (temperatureK: number): number => {
      const pressure = this.water.saturationPressure(temperatureK);
      if (!pressure.validity.inRange || !Number.isFinite(pressure.value)) return Number.NaN;
      const activity = useConde
        ? CondeRelativePressure.activity(xi, temperatureK / tc, pi as number[])
        : this.zemaitis.waterActivityValue(solute, xi, temperatureK);
      if (activity === undefined || !Number.isFinite(activity)) return Number.NaN;
      return activity * pressure.value - pressurePa;
    };
    return this.signChangeRoot(residual, lo, hi);
  }

  private saturationHit(solute: string, temperatureK: number) {
    const tc = this.water.criticalTemperature();
    if (tc === undefined || !this.waterTemperatureAllowed(temperatureK)) return undefined;
    const branches = this.branches(solute);
    if (branches.length === 0) return undefined;
    return CondeSolubility.crystallization(temperatureK, tc, branches);
  }

  private correlation(solute: string, property: string): SolutionPropertyCorrelation | undefined {
    return SolutionDataStore.correlation(
      solute,
      property,
      SOLUTION_DATA_MODEL.CONDE_2014,
    );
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

  private concentrationAllowed(correlation: SolutionPropertyCorrelation, xi: number): boolean {
    return xi >= correlation.validRange.concentrationMin
      && xi < correlation.validRange.concentrationMax
      && xi < SOLUTION_PROPERTY.MASS_FRACTION_OPEN_MAX;
  }

  private waterTemperatureAllowed(temperatureK: number): boolean {
    const probe = this.water.saturationPressure(temperatureK);
    return probe.validity.inRange && Number.isFinite(probe.value);
  }

  private signChangeRoot(
    f: (x: number) => number,
    lo: number,
    hi: number,
  ): number | undefined {
    const steps = SOLUTION_PROPERTY.SIGN_SAMPLES;
    let previousX = lo;
    let previousY = f(lo);
    for (let i = 1; i <= steps; i += 1) {
      const x = lo + ((hi - lo) * i) / steps;
      const y = f(x);
      if (Number.isFinite(previousY) && Number.isFinite(y) && previousY * y < 0) {
        return brentq(f, previousX, x, SOLUTION_PROPERTY.ROOT_TOL).root;
      }
      if (Number.isFinite(y) && y === 0) return x;
      previousX = x;
      previousY = y;
    }
    return undefined;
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
