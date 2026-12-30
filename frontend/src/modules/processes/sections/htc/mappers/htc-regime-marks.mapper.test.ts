import { describe, expect, it } from 'vitest';
import type { BoilingCurve } from '../types/boiling-curve.type';
import { htcRegimeMarks } from './htc-regime-marks.mapper';

const anchor = (T_wall_K: number) => ({ T_wall_K, deltaT_K: T_wall_K - 373.15, q_W_m2: 1, h_W_m2K: 1, method: '' });
const point = (T_wall_K: number) => ({ T_wall_K, q_W_m2: 1, h_W_m2K: 1, regime: 'film' as const });
const CURVE: BoilingCurve = {
  T_sat_K: 373.15, onset: anchor(423.15), peak: anchor(573.15), minimum: anchor(973.15),
  points: [point(293.15), point(1273.15)], warnings: [],
};

describe('htcRegimeMarks', () => {
  it('marks saturation with dots and every switch with dashes', () => {
    const { lines } = htcRegimeMarks(CURVE, 'C');
    expect(lines.map((line) => [Math.round(line.value), line.dashStyle])).toEqual([
      [100, 'Dot'], [150, 'Dash'], [300, 'Dash'], [700, 'Dash'],
    ]);
    expect(lines[0].label).toBe('saturation 100 °C');
    expect(lines.map((line) => line.footLabelSide)).toEqual(['left', 'right', 'right', 'right']);
  });

  it('names the regimes between the switches', () => {
    const { bands } = htcRegimeMarks(CURVE, 'K');
    expect(bands.map((band) => band.label)).toEqual(['convection', 'developed nucleate', 'transition', 'film']);
    expect(bands[0].to).toBeCloseTo(423.15);
  });

  it('joins saturation and the start of boiling when they coincide', () => {
    const { lines, bands } = htcRegimeMarks({ ...CURVE, onset: undefined, points: [point(374), point(1273)] }, 'K');
    expect(lines[0].label).toContain('saturation, boiling');
    expect(bands[0].label).toBe('developed nucleate');
  });

  it('marks the self-regulated window and keeps the peak', () => {
    const { lines, bands } = htcRegimeMarks(CURVE, 'K', { minimum_K: 440, maximum_K: 560 });
    expect(lines.map((line) => line.label)).toEqual([
      'saturation 373.1 K', 'boiling 423.1 K', 'T II 440 K', 'peak flux 573.1 K', 'T I 560 K', 'film 973.1 K',
    ]);
    expect(bands.map((band) => band.label)).toEqual([
      'convection', '', 'developed nucleate', '', 'transition', 'film',
    ]);
  });

  it('keeps the developed-nucleate name when the window is narrow', () => {
    const { bands } = htcRegimeMarks(CURVE, 'K', { minimum_K: 440, maximum_K: 441 });
    const developed = bands.find((band) => band.label === 'developed nucleate');
    expect(developed?.overflow).toBe(true);
  });

  it('gives nothing without a saturation temperature', () => {
    expect(htcRegimeMarks({ points: [], warnings: [] }, 'C')).toEqual({ lines: [], bands: [] });
  });
});
