import { Injectable } from '@nestjs/common';
import { brentq } from '../../../common/utils/root-finding';
import { SOLUTION_SOURCE } from '../constants/solution-source.constants';
import { HeatTreatmentConfidence } from '../enums/heat-treatment-confidence.enum';
import { PropertyRangeFlag } from '../enums/property-range-flag.enum';
import { SOLUTION_PROPERTY } from '../constants/solution-property.constants';
import { PropertyPrediction } from '../types/property-prediction.type';
import { SolubilityBranch } from '../types/solubility-branch.type';
import { SolutionPropertyCorrelation } from '../types/solution-property-correlation.type';
import { SolutionPropertyResult } from '../types/solution-property-result.type';
import { ValueBasis } from '../types/value-basis.type';
import { CondeRelativePressure } from '../utils/conde-relative-pressure';
import { CondeSolubility } from '../utils/conde-solubility';
import { CondeTransport } from '../utils/conde-transport';
import { SolutionCompoundStore } from '../utils/solution-compound-store';
import { WaterSaturationPressureService } from './water-saturation-pressure.service';

export type SolutionPropertyQuery = {
  solute: string;
  massFraction: number;
  temperatureK: number;
  pressurePa: number;
};

const MISSING_WATER_AUXILIARY =
  'Pure-water factor is an IAPWS appendix or a figure; those coefficients are not in the registered correlation';

/**
 * Activity → boiling point → saturation → transport.
 * Outside a registered range, or with no registered model, the property is refused.
 */
@Injectable()
export class SolutionPropertyService {
  constructor(private readonly water: WaterSaturationPressureService) {}

  predict(query: SolutionPropertyQuery): SolutionPropertyResult {
    const { solute, massFraction, temperatureK, pressurePa } = query;
    return {
      solute,
      massFraction,
      temperatureK,
      pressurePa,
      waterActivity: this.activity(solute, massFraction, temperatureK),
      boilingTemperature: this.boiling(solute, massFraction, pressurePa),
      saturationConcentration: this.saturation(solute, temperatureK),
      boilingSaturation: this.boilingSaturation(solute, pressurePa),
      density: this.transport(solute, 'density', massFraction, temperatureK),
      viscosity: this.missingWater(solute, 'viscosity'),
      thermalConductivity: this.missingWater(solute, 'thermalConductivity'),
      heatCapacity: this.missingWater(solute, 'heatCapacity'),
      surfaceTension: this.transport(solute, 'surfaceTension', massFraction, temperatureK),
    };
  }

  private activity(solute: string, xi: number, temperatureK: number): PropertyPrediction {
    const correlation = this.correlation(solute, 'waterActivity');
    const pi = correlation?.coefficients.pi;
    const tc = this.water.criticalTemperature();
    if (!correlation || !Array.isArray(pi) || tc === undefined) {
      return this.refused('No registered water-activity model');
    }
    if (!this.concentrationAllowed(correlation, xi) || !this.waterTemperatureAllowed(temperatureK)) {
      return this.refused('Outside the registered concentration or water-temperature range', correlation);
    }
    const value = CondeRelativePressure.activity(xi, temperatureK / tc, pi);
    if (!Number.isFinite(value) || value <= 0 || value > 1) {
      return this.refused('Activity left the physical interval (0, 1]', correlation);
    }
    return this.ready(value, '1', correlation);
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

  private transport(
    solute: string,
    property: 'density' | 'surfaceTension',
    xi: number,
    temperatureK: number,
  ): PropertyPrediction {
    const correlation = this.correlation(solute, property);
    const tc = this.water.criticalTemperature();
    if (!correlation || tc === undefined) return this.refused('No registered correlation');
    if (!this.concentrationAllowed(correlation, xi) || !this.waterTemperatureAllowed(temperatureK)) {
      return this.refused('Outside the registered concentration or water-temperature range', correlation);
    }
    const theta = temperatureK / tc;
    const value = property === 'density'
      ? CondeTransport.density(xi, theta, correlation)
      : CondeTransport.surfaceTension(xi, theta, correlation);
    if (value === undefined || !Number.isFinite(value) || value <= 0) {
      return this.refused('Correlation did not return a positive value', correlation);
    }
    const unit = property === 'density' ? 'kg/m3' : 'N/m';
    return this.ready(value, unit, correlation);
  }

  private missingWater(solute: string, property: string): PropertyPrediction {
    const correlation = this.correlation(solute, property);
    if (!correlation) return this.refused('No registered correlation');
    return this.refused(MISSING_WATER_AUXILIARY, correlation);
  }

  private boilingTemperature(
    solute: string,
    xi: number,
    pressurePa: number,
  ): number | undefined {
    const correlation = this.correlation(solute, 'waterActivity');
    const pi = correlation?.coefficients.pi;
    const tc = this.water.criticalTemperature();
    if (!correlation || !Array.isArray(pi) || tc === undefined || !(pressurePa > 0)) return undefined;
    if (!this.concentrationAllowed(correlation, xi)) return undefined;
    const psat = this.water.saturationPressure(tc * 0.5);
    const lo = psat.validity.min;
    const hi = psat.validity.max;
    if (lo === null || hi === null || !(hi > lo)) return undefined;
    const residual = (temperatureK: number): number => {
      const pressure = this.water.saturationPressure(temperatureK);
      if (!pressure.validity.inRange || !Number.isFinite(pressure.value)) return Number.NaN;
      const activity = CondeRelativePressure.activity(xi, temperatureK / tc, pi);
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
    return this.correlations().find((row) => row.solute === solute && row.property === property);
  }

  private branches(solute: string): SolubilityBranch[] {
    return this.correlations()
      .filter((row) => row.solute === solute && row.property === 'solubilityBoundary')
      .map((row) => SolutionPropertyService.toBranch(row))
      .filter((row): row is SolubilityBranch => row !== undefined);
  }

  private correlations(): SolutionPropertyCorrelation[] {
    return SolutionCompoundStore.correlations(SOLUTION_SOURCE.conde2014);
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
  ): PropertyPrediction {
    const basis = correlation ? SolutionPropertyService.literature(correlation.basis) : {};
    return {
      flag: PropertyRangeFlag.InRange,
      value,
      unit,
      ref: basis.ref,
      page: basis.page,
      confidence: correlation?.confidence ?? HeatTreatmentConfidence.Fitted,
    };
  }

  private refused(
    message: string,
    correlation?: SolutionPropertyCorrelation,
  ): PropertyPrediction {
    const basis = correlation ? SolutionPropertyService.literature(correlation.basis) : {};
    return {
      flag: PropertyRangeFlag.Refused,
      ref: basis.ref,
      page: basis.page,
      message,
    };
  }

  private static literature(basis: ValueBasis): { ref?: string; page?: number } {
    if ('ref' in basis) return { ref: basis.ref, page: basis.page };
    return {};
  }

  private static toBranch(row: SolutionPropertyCorrelation): SolubilityBranch | undefined {
    const aux = row.auxiliaries;
    const coefficients = row.coefficients.A;
    if (!aux || !Array.isArray(coefficients)) return undefined;
    const form = aux.form;
    const solid = aux.solid;
    const order = aux.order;
    if (
      (form !== 'polynomial' && form !== 'licl-ice' && form !== 'cacl2-ice')
      || typeof solid !== 'string'
      || typeof order !== 'number'
    ) {
      return undefined;
    }
    return {
      solid,
      order,
      ice: aux.ice === true,
      form,
      coefficients,
      ref: SolutionPropertyService.literature(row.basis).ref ?? '',
      page: SolutionPropertyService.literature(row.basis).page,
    };
  }
}
