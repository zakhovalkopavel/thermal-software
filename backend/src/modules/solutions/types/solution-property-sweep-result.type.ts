import { PropertyPrediction } from '../../heat-treatment/types/property-prediction.type';
import { SolutionSweepAxis } from '../enums/solution-sweep-axis.enum';
import { SolutionPropertySweepPoint } from './solution-property-sweep-point.type';
import { SolutionSweepMeasuredSeries } from './solution-sweep-measured-series.type';

/** Sweep response: calculated grid, measured slice, limits, and per-point prediction objects. */
export type SolutionPropertySweepResult = {
  solute: string;
  pressurePa: number;
  axis: SolutionSweepAxis;
  massFraction?: number;
  temperatureK?: number;
  boilingTemperature: PropertyPrediction;
  freezeOutConcentration: PropertyPrediction;
  saturationConcentration: PropertyPrediction;
  boilingSaturation: PropertyPrediction;
  points: SolutionPropertySweepPoint[];
  measured: SolutionSweepMeasuredSeries;
};
