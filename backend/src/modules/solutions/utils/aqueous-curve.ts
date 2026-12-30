import { brentq } from '../../../common/utils/root-finding';
import { AQUEOUS_DIAGRAM } from '../constants/aqueous-diagram.constants';
import { AqueousCurveFit } from '../types/aqueous-curve-fit.type';
import { AqueousLiquidusBranch } from '../types/aqueous-liquidus-branch.type';

/**
 * Evaluates and inverts stored aqueous-diagram fits.
 * Coefficients are used as written; nothing is refitted.
 */
export class AqueousCurve {
  static polynomial(coefficients: number[], x: number): number {
    let value = 0;
    for (let i = coefficients.length - 1; i >= 0; i -= 1) {
      value = value * x + coefficients[i];
    }
    return value;
  }

  static wtPercent(massFraction: number): number {
    return massFraction * AQUEOUS_DIAGRAM.WT_PERCENT_PER_FRACTION;
  }

  static massFraction(wtPercent: number): number {
    return wtPercent / AQUEOUS_DIAGRAM.WT_PERCENT_PER_FRACTION;
  }

  static kelvin(temperatureC: number): number {
    return temperatureC + AQUEOUS_DIAGRAM.ZERO_CELSIUS_K;
  }

  static celsius(temperatureK: number): number {
    return temperatureK - AQUEOUS_DIAGRAM.ZERO_CELSIUS_K;
  }

  /** Temperature [°C] of a branch at salt wt%, or undefined outside the drawn span. */
  static temperatureAtWt(branch: AqueousLiquidusBranch, wtPercent: number): number | undefined {
    for (const fit of branch.fits ?? []) {
      if (!AqueousCurve.wtInFit(fit, wtPercent)) continue;
      const temperatureC = AqueousCurve.temperatureFromFit(fit, wtPercent);
      if (temperatureC !== undefined) return temperatureC;
    }
    return undefined;
  }

  /** Salt wt% of a branch at temperature [°C], or undefined outside the drawn span. */
  static wtAtTemperature(branch: AqueousLiquidusBranch, temperatureC: number): number | undefined {
    const hits: number[] = [];
    for (const fit of branch.fits ?? []) {
      if (!AqueousCurve.temperatureInFit(fit, temperatureC)) continue;
      const wt = AqueousCurve.wtFromFit(fit, temperatureC);
      if (wt !== undefined) hits.push(wt);
    }
    if (hits.length === 0) return undefined;
    return hits.reduce((best, row) => (row > best ? row : best));
  }

  static wtSpan(branch: AqueousLiquidusBranch): { min: number; max: number } | undefined {
    return AqueousCurve.span(branch, 0);
  }

  static temperatureSpanC(branch: AqueousLiquidusBranch): { min: number; max: number } | undefined {
    return AqueousCurve.span(branch, 1);
  }

  static startPoint(branch: AqueousLiquidusBranch): [number, number] | undefined {
    const fit = branch.fits?.[0];
    if (fit) return fit.from;
    const point = branch.points?.[0];
    return point && point.length >= 2 ? [point[0], point[1]] : undefined;
  }

  static endPoint(branch: AqueousLiquidusBranch): [number, number] | undefined {
    const fits = branch.fits ?? [];
    const fit = fits[fits.length - 1];
    if (fit) return fit.to;
    const points = branch.points ?? [];
    const point = points[points.length - 1];
    return point && point.length >= 2 ? [point[0], point[1]] : undefined;
  }

  static hasFits(branch: AqueousLiquidusBranch): boolean {
    return Array.isArray(branch.fits) && branch.fits.length > 0
      && branch.fits.every((fit) => AqueousCurve.fitReady(fit));
  }

  private static temperatureFromFit(fit: AqueousCurveFit, wtPercent: number): number | undefined {
    if (fit.kind === 'explicit' && fit.variable === 'wt' && fit.coefficients) {
      return AqueousCurve.polynomial(fit.coefficients, wtPercent);
    }
    if (fit.kind === 'explicit' && fit.variable === 'temperature' && fit.coefficients) {
      const lo = Math.min(fit.from[1], fit.to[1]);
      const hi = Math.max(fit.from[1], fit.to[1]);
      const inverted = AqueousCurve.root((temperatureC) => (
        AqueousCurve.polynomial(fit.coefficients!, temperatureC) - wtPercent
      ), lo, hi);
      return inverted ?? AqueousCurve.endpointTemperature(fit, wtPercent);
    }
    if (fit.kind === 'parametric' && fit.x && fit.y) {
      const s = AqueousCurve.root((span) => (
        AqueousCurve.polynomial(fit.x!, span) - wtPercent
      ), AQUEOUS_DIAGRAM.SPAN_S_MIN, AQUEOUS_DIAGRAM.SPAN_S_MAX);
      return s === undefined ? undefined : AqueousCurve.polynomial(fit.y, s);
    }
    return undefined;
  }

  private static wtFromFit(fit: AqueousCurveFit, temperatureC: number): number | undefined {
    if (fit.kind === 'explicit' && fit.variable === 'temperature' && fit.coefficients) {
      return AqueousCurve.polynomial(fit.coefficients, temperatureC);
    }
    if (fit.kind === 'explicit' && fit.variable === 'wt' && fit.coefficients) {
      const lo = Math.min(fit.from[0], fit.to[0]);
      const hi = Math.max(fit.from[0], fit.to[0]);
      const inverted = AqueousCurve.root((wt) => (
        AqueousCurve.polynomial(fit.coefficients!, wt) - temperatureC
      ), lo, hi);
      return inverted ?? AqueousCurve.endpointWt(fit, temperatureC);
    }
    if (fit.kind === 'parametric' && fit.x && fit.y) {
      const s = AqueousCurve.root((span) => (
        AqueousCurve.polynomial(fit.y!, span) - temperatureC
      ), AQUEOUS_DIAGRAM.SPAN_S_MIN, AQUEOUS_DIAGRAM.SPAN_S_MAX);
      return s === undefined ? undefined : AqueousCurve.polynomial(fit.x, s);
    }
    return undefined;
  }

  private static wtInFit(fit: AqueousCurveFit, wtPercent: number): boolean {
    const lo = Math.min(fit.from[0], fit.to[0]) - AQUEOUS_DIAGRAM.JOIN_WT_TOL;
    const hi = Math.max(fit.from[0], fit.to[0]) + AQUEOUS_DIAGRAM.JOIN_WT_TOL;
    return wtPercent >= lo && wtPercent <= hi;
  }

  private static temperatureInFit(fit: AqueousCurveFit, temperatureC: number): boolean {
    const lo = Math.min(fit.from[1], fit.to[1]) - AQUEOUS_DIAGRAM.JOIN_T_TOL_C;
    const hi = Math.max(fit.from[1], fit.to[1]) + AQUEOUS_DIAGRAM.JOIN_T_TOL_C;
    return temperatureC >= lo && temperatureC <= hi;
  }

  private static span(
    branch: AqueousLiquidusBranch,
    index: 0 | 1,
  ): { min: number; max: number } | undefined {
    const fits = branch.fits ?? [];
    if (fits.length === 0) return undefined;
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (const fit of fits) {
      min = Math.min(min, fit.from[index], fit.to[index]);
      max = Math.max(max, fit.from[index], fit.to[index]);
    }
    return Number.isFinite(min) && Number.isFinite(max) ? { min, max } : undefined;
  }

  /** Drawn endpoint when the stored polynomial misses that end by less than the join tolerance. */
  private static endpointTemperature(fit: AqueousCurveFit, wtPercent: number): number | undefined {
    if (Math.abs(wtPercent - fit.from[0]) <= AQUEOUS_DIAGRAM.JOIN_WT_TOL) return fit.from[1];
    if (Math.abs(wtPercent - fit.to[0]) <= AQUEOUS_DIAGRAM.JOIN_WT_TOL) return fit.to[1];
    return undefined;
  }

  private static endpointWt(fit: AqueousCurveFit, temperatureC: number): number | undefined {
    if (Math.abs(temperatureC - fit.from[1]) <= AQUEOUS_DIAGRAM.JOIN_T_TOL_C) return fit.from[0];
    if (Math.abs(temperatureC - fit.to[1]) <= AQUEOUS_DIAGRAM.JOIN_T_TOL_C) return fit.to[0];
    return undefined;
  }

  private static fitReady(fit: AqueousCurveFit): boolean {
    if (!Array.isArray(fit.from) || !Array.isArray(fit.to)) return false;
    if (fit.kind === 'parametric') {
      return Array.isArray(fit.x) && Array.isArray(fit.y) && fit.x.length > 0 && fit.y.length > 0;
    }
    return fit.kind === 'explicit'
      && (fit.variable === 'wt' || fit.variable === 'temperature')
      && Array.isArray(fit.coefficients)
      && fit.coefficients.length > 0;
  }

  private static root(
    f: (x: number) => number,
    lo: number,
    hi: number,
  ): number | undefined {
    if (!(hi > lo)) return undefined;
    const steps = AQUEOUS_DIAGRAM.SIGN_SAMPLES;
    let previousX = lo;
    let previousY = f(lo);
    if (previousY === 0) return lo;
    for (let i = 1; i <= steps; i += 1) {
      const x = lo + ((hi - lo) * i) / steps;
      const y = f(x);
      if (!Number.isFinite(previousY) || !Number.isFinite(y)) {
        previousX = x;
        previousY = y;
        continue;
      }
      if (y === 0) return x;
      if (previousY * y < 0) {
        return brentq(f, previousX, x, AQUEOUS_DIAGRAM.ROOT_TOL).root;
      }
      previousX = x;
      previousY = y;
    }
    return undefined;
  }
}
