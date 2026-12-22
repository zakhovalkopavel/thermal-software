import { Injectable } from '@nestjs/common';
import { brentq } from '../../../common/utils/root-finding';
import { SOLUTION_DATA_MODEL } from '../../heat-treatment/constants/solution-data-model.constants';
import { SOLUTION_PROPERTY } from '../../heat-treatment/constants/solution-property.constants';
import { HeatTreatmentConfidence } from '../../heat-treatment/enums/heat-treatment-confidence.enum';
import { WaterSaturationPressureService } from '../../heat-treatment/services/water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from '../../heat-treatment/services/zemaitis-solution-activity.service';
import { PropertyPrediction } from '../../heat-treatment/types/property-prediction.type';
import { SolutionPropertyCorrelation } from '../../heat-treatment/types/solution-property-correlation.type';
import { ValueBasis } from '../../heat-treatment/types/value-basis.type';
import { CondeRelativePressure } from '../../heat-treatment/utils/conde-relative-pressure';
import { SolutionDataStore } from '../../heat-treatment/utils/solution-data-store';
import { AQUEOUS_DIAGRAM } from '../constants/aqueous-diagram.constants';
import { SolutionPrediction } from '../utils/solution-prediction';

/** Activity boiling root a_w P_sat(T) = P, used for Conde salts and off-atmosphere pressures. */
@Injectable()
export class SolutionActivityBoilingService {
  constructor(
    private readonly water: WaterSaturationPressureService,
    private readonly zemaitis: ZemaitisSolutionActivityService,
  ) {}

  temperature(solute: string, xi: number, pressurePa: number): number | undefined {
    const tc = this.water.criticalTemperature();
    if (tc === undefined || !(pressurePa > 0)) return undefined;
    const conde = this.correlation(solute);
    const pi = conde?.coefficients.pi;
    const useConde = !!conde && Array.isArray(pi) && this.concentrationAllowed(conde, xi);
    if (!useConde) {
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

  ready(solute: string, value: number, unit: string): PropertyPrediction {
    const correlation = this.correlation(solute);
    const basis = correlation ? this.literature(correlation.basis) : {};
    return SolutionPrediction.ready(value, unit, {
      ref: basis.ref,
      page: basis.page,
      confidence: correlation?.confidence ?? HeatTreatmentConfidence.Fitted,
    });
  }

  private correlation(solute: string): SolutionPropertyCorrelation | undefined {
    return SolutionDataStore.correlation(solute, 'waterActivity', SOLUTION_DATA_MODEL.CONDE_2014);
  }

  private concentrationAllowed(correlation: SolutionPropertyCorrelation, xi: number): boolean {
    return xi >= correlation.validRange.concentrationMin
      && xi < correlation.validRange.concentrationMax
      && xi < SOLUTION_PROPERTY.MASS_FRACTION_OPEN_MAX;
  }

  private signChangeRoot(f: (x: number) => number, lo: number, hi: number): number | undefined {
    const steps = AQUEOUS_DIAGRAM.SIGN_SAMPLES;
    let previousX = lo;
    let previousY = f(lo);
    for (let i = 1; i <= steps; i += 1) {
      const x = lo + ((hi - lo) * i) / steps;
      const y = f(x);
      if (Number.isFinite(previousY) && Number.isFinite(y) && previousY * y < 0) {
        return brentq(f, previousX, x, AQUEOUS_DIAGRAM.ROOT_TOL).root;
      }
      if (Number.isFinite(y) && y === 0) return x;
      previousX = x;
      previousY = y;
    }
    return undefined;
  }

  private literature(basis: ValueBasis): { ref?: string; page?: number } {
    if ('ref' in basis) return { ref: basis.ref, page: basis.page };
    return {};
  }
}
