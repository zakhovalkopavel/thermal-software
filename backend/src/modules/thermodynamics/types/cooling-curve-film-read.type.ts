/** Film-collapse read from one stored cooling curve. */
export type CoolingCurveFilmRead = {
  curveId: string;
  temperature_K?: number;
  noFilmStage: boolean;
  probeMaterial: string;
  probeDiameter_m: number;
  bathTemperature_K: number;
  quenchant: string;
  thermocouple: string;
};
