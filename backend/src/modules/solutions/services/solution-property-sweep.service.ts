import { BadRequestException, Injectable } from '@nestjs/common';
import { SolutionPropertyService } from '../../heat-treatment/services/solution-property.service';
import { SolutionBoilingSleService } from './solution-boiling-sle.service';
import { SolutionPropertySweepQueryDto } from '../dto/solution-property-sweep-query.dto';
import { SolutionSweepAxis } from '../enums/solution-sweep-axis.enum';
import { SolutionPropertySweepPoint } from '../types/solution-property-sweep-point.type';
import { SolutionPropertySweepResult } from '../types/solution-property-sweep-result.type';
import { SolutionSweepMeasurements } from '../utils/solution-sweep-measurements';

/**
 * Temperature and concentration grids that reuse the single-state property path.
 * Grid points stay on the correlation. Stored measurements are a separate series.
 */
@Injectable()
export class SolutionPropertySweepService {
  constructor(
    private readonly properties: SolutionPropertyService,
    private readonly sle: SolutionBoilingSleService,
  ) {}

  sweep(query: SolutionPropertySweepQueryDto): SolutionPropertySweepResult {
    this.assertFixed(query);
    const axisValues = SolutionPropertySweepService.grid(query.from, query.to, query.pointCount);
    const massFraction = query.massFraction ?? query.from;
    const temperatureK = query.temperatureK ?? query.from;
    const points = axisValues.map((axisValue) => this.point(query, axisValue));
    return {
      solute: query.solute,
      pressurePa: query.pressurePa,
      axis: query.axis,
      massFraction: query.axis === SolutionSweepAxis.Temperature ? query.massFraction : undefined,
      temperatureK: query.axis === SolutionSweepAxis.MassFraction ? query.temperatureK : undefined,
      boilingTemperature: this.sle.boiling(query.solute, massFraction, query.pressurePa),
      freezeOutConcentration: this.sle.freezeOut(query.solute, temperatureK),
      saturationConcentration: this.sle.saturation(query.solute, temperatureK),
      boilingSaturation: this.sle.boilingSaturation(query.solute, query.pressurePa),
      points,
      measured: SolutionSweepMeasurements.series(
        query.solute,
        query.pressurePa,
        query.axis,
        temperatureK,
        massFraction,
        query.from,
        query.to,
      ),
    };
  }

  private point(query: SolutionPropertySweepQueryDto, axisValue: number): SolutionPropertySweepPoint {
    const temperatureK = query.axis === SolutionSweepAxis.Temperature
      ? axisValue
      : query.temperatureK!;
    const massFraction = query.axis === SolutionSweepAxis.MassFraction
      ? axisValue
      : query.massFraction!;
    const bundle = this.properties.predict({
      solute: query.solute,
      massFraction,
      temperatureK,
      pressurePa: query.pressurePa,
      preferMeasured: false,
    });
    return {
      axisValue,
      temperatureK,
      massFraction,
      waterActivity: bundle.waterActivity,
      meanIonicActivityCoefficient: bundle.meanIonicActivityCoefficient,
      density: bundle.density,
      viscosity: bundle.viscosity,
      thermalConductivity: bundle.thermalConductivity,
      heatCapacity: bundle.heatCapacity,
      surfaceTension: bundle.surfaceTension,
    };
  }

  private assertFixed(query: SolutionPropertySweepQueryDto): void {
    if (query.axis === SolutionSweepAxis.Temperature && query.massFraction === undefined) {
      throw new BadRequestException('massFraction is required when axis is temperature');
    }
    if (query.axis === SolutionSweepAxis.MassFraction && query.temperatureK === undefined) {
      throw new BadRequestException('temperatureK is required when axis is massFraction');
    }
    if (!(query.to > query.from) && query.to !== query.from) {
      throw new BadRequestException('to must be greater than or equal to from');
    }
  }

  static grid(from: number, to: number, pointCount: number): number[] {
    if (pointCount === 1) return [from];
    const step = (to - from) / (pointCount - 1);
    return Array.from({ length: pointCount }, (_, index) => from + step * index);
  }
}
