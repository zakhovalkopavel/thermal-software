import { describe, expect, it } from 'vitest';
import { formatHtcTemperature } from './format-htc-temperature.mapper';
import { htcRegimeRangeRows } from './htc-regime-range-rows.mapper';

const HINT = {
  regime: 'nucleate' as const,
  boilingTemperature_K: 373.15,
  criticalTemperature_K: 403.15,
  leidenfrostTemperature_K: 493.15,
  q_crit_W_m2: 1.1e6,
  q_min_W_m2: 1.9e4,
  missingBoundaries: [],
  notes: [],
};

describe('htc › regime-range-rows', () => {
  it('lists convection, developed nucleate, transition and film windows in kelvin', () => {
    const rows = htcRegimeRangeRows(HINT, 'K');
    expect(rows[0]).toEqual({
      regime: 'Convection',
      window: `surface at or below ${formatHtcTemperature(373.15, 'K')}`,
    });
    expect(rows[1]).toEqual({
      regime: 'Developed nucleate boiling',
      window: `${formatHtcTemperature(373.15, 'K')} to ${formatHtcTemperature(403.15, 'K')}`,
    });
    expect(rows[2].regime).toBe('Transition');
    expect(rows[3]).toEqual({
      regime: 'Film boiling',
      window: `surface above ${formatHtcTemperature(493.15, 'K')}`,
    });
  });

  it('formats the same windows in Celsius', () => {
    expect(htcRegimeRangeRows(HINT, 'C')[1].window).toBe(
      `${formatHtcTemperature(373.15, 'C')} to ${formatHtcTemperature(403.15, 'C')}`,
    );
  });
});
