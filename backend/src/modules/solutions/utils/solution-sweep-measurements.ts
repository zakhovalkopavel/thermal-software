import { SOLUTION_MEASUREMENT } from '../../heat-treatment/constants/solution-measurement.constants';
import { SolutionMeasurementPoint } from '../../heat-treatment/types/solution-measurement-point.type';
import { SolutionMeasurements } from '../../heat-treatment/utils/solution-measurements';
import { SolutionSweepAxis } from '../enums/solution-sweep-axis.enum';
import { SolutionSweepMeasuredSeries } from '../types/solution-sweep-measured-series.type';

const PLOT_PROPERTIES = [
  'waterActivity',
  'meanIonicActivityCoefficient',
  'density',
  'viscosity',
  'thermalConductivity',
  'heatCapacity',
  'surfaceTension',
] as const;

/**
 * Stored measurements that match the fixed coordinate of a property sweep.
 */
export class SolutionSweepMeasurements {
  static series(
    solute: string,
    pressurePa: number,
    axis: SolutionSweepAxis,
    temperatureK: number,
    massFraction: number,
    from: number,
    to: number,
  ): SolutionSweepMeasuredSeries {
    const series = {} as SolutionSweepMeasuredSeries;
    for (const property of PLOT_PROPERTIES) {
      series[property] = SolutionSweepMeasurements.property(
        solute,
        property,
        pressurePa,
        axis,
        temperatureK,
        massFraction,
        from,
        to,
      );
    }
    return series;
  }

  private static property(
    solute: string,
    property: string,
    pressurePa: number,
    axis: SolutionSweepAxis,
    temperatureK: number,
    massFraction: number,
    from: number,
    to: number,
  ): SolutionMeasurementPoint[] {
    return SolutionMeasurements.list(solute, property, pressurePa)
      .filter((point) => SolutionSweepMeasurements.onSlice(
        point, axis, temperatureK, massFraction, from, to,
      ))
      .sort((left, right) => (
        SolutionSweepMeasurements.axisValue(left, axis)
        - SolutionSweepMeasurements.axisValue(right, axis)
      ));
  }

  private static onSlice(
    point: SolutionMeasurementPoint,
    axis: SolutionSweepAxis,
    temperatureK: number,
    massFraction: number,
    from: number,
    to: number,
  ): boolean {
    const axisValue = SolutionSweepMeasurements.axisValue(point, axis);
    if (axisValue < from || axisValue > to) return false;
    if (axis === SolutionSweepAxis.Temperature) {
      return Math.abs(point.massFraction - massFraction)
        <= SOLUTION_MEASUREMENT.MASS_FRACTION_MATCH;
    }
    return Math.abs(point.temperatureK - temperatureK)
      <= SOLUTION_MEASUREMENT.TEMPERATURE_MATCH_K;
  }

  private static axisValue(
    point: SolutionMeasurementPoint,
    axis: SolutionSweepAxis,
  ): number {
    return axis === SolutionSweepAxis.Temperature ? point.temperatureK : point.massFraction;
  }
}
