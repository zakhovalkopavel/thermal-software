import { TemperatureTimePoint } from './temperature-time-point.type';

export type CctPhaseCurves = {
  name: string;
  start: TemperatureTimePoint[];
  finish: TemperatureTimePoint[];
  fiftyPercent?: TemperatureTimePoint[];
};
