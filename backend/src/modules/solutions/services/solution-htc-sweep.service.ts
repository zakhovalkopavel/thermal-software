import { BadRequestException, Injectable } from '@nestjs/common';
import { SOLUTION_HTC_SWEEP } from '../constants/solution-htc-sweep.constants';
import { SolutionHtcQueryDto } from '../dto/solution-htc-query.dto';
import { SolutionHtcSweepQueryDto } from '../dto/solution-htc-sweep-query.dto';
import { SolutionHtcRegime } from '../enums/solution-htc-regime.enum';
import { SolutionHtcSweepAxis } from '../enums/solution-htc-sweep-axis.enum';
import { SolutionHtcPoint } from '../types/solution-htc-point.type';
import { SolutionHtcSweepResult } from '../types/solution-htc-sweep-result.type';
import { SolutionBoilingSleService } from './solution-boiling-sle.service';
import { SolutionHtcService } from './solution-htc.service';
import { SolutionNucleateWindowService } from './solution-nucleate-window.service';
import { SolutionPropertySweepService } from './solution-property-sweep.service';

/**
 * Solution HTC grids versus bath temperature, mass fraction, or wall
 * temperature. The wall-temperature axis stops at the nucleate ceiling.
 */
@Injectable()
export class SolutionHtcSweepService {
  constructor(
    private readonly htc: SolutionHtcService,
    private readonly sle: SolutionBoilingSleService,
    private readonly window: SolutionNucleateWindowService,
  ) {}

  sweep(query: SolutionHtcSweepQueryDto): SolutionHtcSweepResult {
    this.assertFixed(query);
    const axisValues = SolutionPropertySweepService.grid(query.from, query.to, query.pointCount);
    const primary = axisValues.map((axisValue) => this.sweepPoint(query, axisValue, false));
    const comparison = query.comparison
      ? axisValues.map((axisValue) => this.sweepPoint(query, axisValue, true))
      : null;
    return { axis: query.axis, primary, comparison };
  }

  private sweepPoint(
    query: SolutionHtcSweepQueryDto,
    axisValue: number,
    comparison: boolean,
  ): SolutionHtcPoint {
    const packed = this.packed(query, axisValue, comparison);
    if (query.axis === SolutionHtcSweepAxis.SurfaceTemperature) {
      return this.overTemperaturePoint(packed);
    }
    return this.htc.evaluatePoint(packed);
  }

  private packed(
    query: SolutionHtcSweepQueryDto,
    axisValue: number,
    comparison: boolean,
  ): SolutionHtcQueryDto {
    const solute = comparison ? (query.comparison?.solute ?? query.solute) : query.solute;
    const massFraction = query.axis === SolutionHtcSweepAxis.MassFraction
      ? axisValue
      : (comparison
        ? (query.comparison?.massFraction ?? query.massFraction ?? query.from)
        : (query.massFraction ?? query.from));
    const temperatureK = query.axis === SolutionHtcSweepAxis.Temperature
      ? axisValue
      : (comparison
        ? (query.comparison?.temperatureK ?? query.temperatureK ?? query.from)
        : (query.temperatureK ?? query.from));
    const T_surface_K = query.axis === SolutionHtcSweepAxis.SurfaceTemperature
      ? axisValue
      : query.T_surface_K!;
    return {
      ...query,
      solute,
      massFraction,
      temperatureK,
      T_surface_K,
    } as SolutionHtcQueryDto;
  }

  private overTemperaturePoint(query: SolutionHtcQueryDto): SolutionHtcPoint {
    const boilingK = this.sle.boilingTemperature(query.solute, query.massFraction, query.pressurePa);
    if (boilingK === undefined) {
      return this.htc.refusedPoint(query, SOLUTION_HTC_SWEEP.missingBoiling);
    }
    const ceilingK = this.ceilingK(query);
    if (ceilingK !== undefined && query.T_surface_K > ceilingK + SOLUTION_HTC_SWEEP.ceilingSlack_K) {
      return this.htc.refusedPoint(query, SOLUTION_HTC_SWEEP.filmOmitted);
    }
    const regime = query.T_surface_K <= boilingK
      ? SolutionHtcRegime.Convection
      : SolutionHtcRegime.Nucleate;
    return this.htc.evaluatePoint({ ...query, regime });
  }

  private ceilingK(query: SolutionHtcQueryDto): number | undefined {
    const bounds = this.window.evaluate(query);
    return bounds.nucleateMaximumTemperature_K ?? bounds.criticalTemperature_K;
  }

  private assertFixed(query: SolutionHtcSweepQueryDto): void {
    if (query.axis === SolutionHtcSweepAxis.Temperature && query.massFraction === undefined) {
      throw new BadRequestException('massFraction is required when axis is temperature');
    }
    if (query.axis === SolutionHtcSweepAxis.MassFraction && query.temperatureK === undefined) {
      throw new BadRequestException('temperatureK is required when axis is massFraction');
    }
    if (query.axis === SolutionHtcSweepAxis.SurfaceTemperature) {
      if (query.massFraction === undefined) {
        throw new BadRequestException('massFraction is required when axis is surfaceTemperature');
      }
      if (query.temperatureK === undefined) {
        throw new BadRequestException('temperatureK is required when axis is surfaceTemperature');
      }
      return;
    }
    if (query.T_surface_K === undefined) {
      throw new BadRequestException('T_surface_K is required unless axis is surfaceTemperature');
    }
  }
}
