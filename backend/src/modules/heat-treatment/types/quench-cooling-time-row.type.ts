/**
 * One cooling-time table row (surface and centre pivoted onto one target).
 */
export type QuenchCoolingTimeRow = {
  concentration?: number;
  temperature: number;
  targetTemperature: number;
  timeSurface?: number;
  timeCenter?: number;
  /** Present when probe diameter varies within the quenchant file. */
  probeDiameter?: number;
  /** Present when the file mixes multiple literature sources. */
  ref?: string;
  page?: number;
};
