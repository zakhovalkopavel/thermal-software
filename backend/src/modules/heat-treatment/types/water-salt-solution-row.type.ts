/**
 * One handbook table row: concentration plus measured property columns.
 * Units live on the parent ``WaterSaltSolution.units`` map.
 */
export type WaterSaltSolutionRow = {
  concentration: number;
  density?: number;
  viscosity?: number;
  freezingPointDepression?: number;
  /** Present only when page is not uniform across the salt file. */
  page?: number;
  /** Present only when T is not uniform across the salt file. */
  T?: number;
};
