import type { PropertyPrediction } from './property-prediction.type';
import type { SolutionPropertySweepPoint } from './solution-property-sweep-point.type';
import type { SolutionSweepAxis } from './solution-sweep-axis.type';
import type { SolutionSweepMeasuredSeries } from './solution-sweep-measured-series.type';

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
