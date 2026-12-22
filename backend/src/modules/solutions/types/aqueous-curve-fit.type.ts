/**
 * One stored piecewise fit on an aqueous liquidus branch.
 * Coordinates are salt wt% and temperature [°C].
 */
export type AqueousCurveFit = {
  kind: 'explicit' | 'parametric';
  variable?: 'wt' | 'temperature';
  degree?: number;
  coefficients?: number[];
  x?: number[];
  y?: number[];
  from: [number, number];
  to: [number, number];
};
