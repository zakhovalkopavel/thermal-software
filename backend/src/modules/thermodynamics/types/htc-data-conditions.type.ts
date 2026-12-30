/** Test conditions of one set. A field the source does not print is absent. */
export type HtcDataConditions = {
  pressurePa?: number;
  pressureAssumed?: boolean;
  bulkSubcoolingK?: number;
  subcoolingAssumed?: boolean;
  bathTemperatureK?: number;
  saturationK?: number;
  wall?: string;
  /** Catalogue id of the wall. Absent when the source names no usable metal. */
  wallCompoundId?: string;
  oxidized?: boolean;
  surfaceFinish?: string;
  geometry?: string;
  heater?: string;
  diameterM?: number;
  mode?: string;
};
