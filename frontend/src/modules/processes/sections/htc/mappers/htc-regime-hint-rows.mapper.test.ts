import { describe, expect, it } from 'vitest';
import { formatValue } from '@/shared/ui/calc';
import { formatHtcTemperature } from './format-htc-temperature.mapper';
import { htcRegimeHintRows } from './htc-regime-hint-rows.mapper';

const HINT = {
  regime: 'convection' as const,
  boilingTemperature_K: 373.15,
  criticalTemperature_K: 403.15,
  nucleateMinimumTemperature_K: 378.15,
  nucleateMaximumTemperature_K: 399.15,
  leidenfrostTemperature_K: 493.15,
  q_crit_W_m2: 3.141e6,
  q_min_W_m2: 18960,
  missingBoundaries: [],
  notes: ['Stainless-steel data stop at 50 K subcooling.'],
};

describe('htc › regime-hint-rows', () => {
  it('puts probable regime, Tsat, Leidenfrost, notes, windows, CHF and MHF in the table body and marks convection', () => {
    const rows = htcRegimeHintRows(HINT, 'K', { followForm: true });
    expect(rows.map((row) => row.label)).toEqual([
      'Probable regime',
      'Tsat',
      'Leidenfrost',
      'Notes',
      'Form regime',
      'Convection',
      'Developed nucleate boiling',
      'Transition',
      'Film boiling',
      'Critical heat flux',
      'Minimum heat flux',
    ]);
    expect(rows.find((row) => row.key === 'probable')?.value).toBe('convection');
    expect(rows.find((row) => row.key === 'tSat')?.value).toBe(formatHtcTemperature(373.15, 'K'));
    expect(rows.find((row) => row.key === 'tSat')?.satLabel).toBe(true);
    expect(rows.find((row) => row.key === 'leidenfrost')?.value).toBe(formatHtcTemperature(493.15, 'K'));
    expect(rows.find((row) => row.key === 'convection')?.value).toBe(
      `surface at or below ${formatHtcTemperature(378.15, 'K')}`,
    );
    expect(rows.find((row) => row.key === 'nucleate')?.value).toBe(
      `${formatHtcTemperature(378.15, 'K')} to ${formatHtcTemperature(399.15, 'K')}`,
    );
    expect(rows.find((row) => row.key === 'convection')?.emphasis).toBe(true);
    expect(rows.find((row) => row.key === 'nucleate')?.emphasis).toBeFalsy();
    expect(rows.find((row) => row.key === 'qCrit')?.value).toBe(`${formatValue(3.141e6)} W/m²`);
    expect(rows.find((row) => row.key === 'qMin')?.value).toBe(`${formatValue(18960)} W/m²`);
  });

  it('formats the same windows in Celsius', () => {
    expect(htcRegimeHintRows(HINT, 'C').find((row) => row.key === 'tSat')?.value).toBe(
      formatHtcTemperature(373.15, 'C'),
    );
    expect(htcRegimeHintRows(HINT, 'C').find((row) => row.key === 'leidenfrost')?.value).toBe(
      formatHtcTemperature(493.15, 'C'),
    );
    expect(htcRegimeHintRows(HINT, 'C').find((row) => row.key === 'nucleate')?.value).toBe(
      `${formatHtcTemperature(378.15, 'C')} to ${formatHtcTemperature(399.15, 'C')}`,
    );
  });
});
