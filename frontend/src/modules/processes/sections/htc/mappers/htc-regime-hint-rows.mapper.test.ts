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
      'Film-boiling minimum T2',
      'Wall at the peak flux T1',
      'Notes',
      'Form regime',
      'Convection',
      'Self-regulated nucleate boiling',
      'Developed nucleate boiling',
      'Transition',
      'Film boiling',
      'Critical heat flux q1',
      'Minimum heat flux q2',
    ]);
    expect(rows.find((row) => row.key === 'probable')?.value).toBe('convection');
    expect(rows.find((row) => row.key === 'tSat')?.value).toBe(formatHtcTemperature(373.15, 'K'));
    expect(rows.find((row) => row.key === 'tSat')?.satLabel).toBe(true);
    expect(rows.find((row) => row.key === 'leidenfrost')?.value).toBe(formatHtcTemperature(493.15, 'K'));
    expect(rows.find((row) => row.key === 'peakWall')?.value).toBe(formatHtcTemperature(403.15, 'K'));
    expect(rows.find((row) => row.key === 'convection')?.value).toBe(
      `surface at or below ${formatHtcTemperature(378.15, 'K')}`,
    );
    expect(rows.find((row) => row.key === 'selfRegulated')?.value).toBe(
      `${formatHtcTemperature(378.15, 'K')} to ${formatHtcTemperature(399.15, 'K')}`,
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

  it('prints the cooler wall first when the nucleate ceiling is below T_II', () => {
    const rows = htcRegimeHintRows({
      ...HINT,
      nucleateMinimumTemperature_K: 390.15,
      nucleateMaximumTemperature_K: 387.15,
    }, 'K');
    const interval = `${formatHtcTemperature(387.15, 'K')} to ${formatHtcTemperature(390.15, 'K')}`;
    expect(rows.find((row) => row.key === 'convection')?.value).toBe(
      `surface at or below ${formatHtcTemperature(390.15, 'K')}`,
    );
    expect(rows.find((row) => row.key === 'selfRegulated')?.value).toBe(interval);
    expect(rows.find((row) => row.key === 'nucleate')?.value).toBe(interval);
    expect(rows.find((row) => row.key === 'transition')?.value).toBe(
      `${formatHtcTemperature(390.15, 'K')} to ${formatHtcTemperature(493.15, 'K')}`,
    );
  });

  it('uses the boiling point as the self-regulated floor when T_II is unnamed', () => {
    const rows = htcRegimeHintRows({
      ...HINT,
      nucleateMinimumTemperature_K: undefined,
      nucleateMaximumTemperature_K: 399.15,
    }, 'K');
    expect(rows.find((row) => row.key === 'selfRegulated')?.value).toBe(
      `${formatHtcTemperature(373.15, 'K')} to ${formatHtcTemperature(399.15, 'K')}`,
    );
  });

  it('keeps the peak wall off the self-regulated interval when T_I is unknown', () => {
    const rows = htcRegimeHintRows({
      ...HINT,
      nucleateMinimumTemperature_K: 393.45,
      nucleateMaximumTemperature_K: undefined,
      criticalTemperature_K: 661.8,
      leidenfrostTemperature_K: 1260.9,
    }, 'K');
    expect(rows.find((row) => row.key === 'selfRegulated')).toBeUndefined();
    expect(rows.find((row) => row.key === 'nucleate')?.value).toBe(
      `${formatHtcTemperature(393.45, 'K')} to ${formatHtcTemperature(661.8, 'K')}`,
    );
    expect(rows.find((row) => row.key === 'convection')?.value).toBe(
      `surface at or below ${formatHtcTemperature(393.45, 'K')}`,
    );
    expect(rows.find((row) => row.key === 'transition')?.value).toBe(
      `${formatHtcTemperature(661.8, 'K')} to ${formatHtcTemperature(1260.9, 'K')}`,
    );
  });

  it('names the algorithm of q1, T1, q2 and T2', () => {
    const rows = htcRegimeHintRows({
      ...HINT,
      q_crit_method: 'lienhard-dhir',
      criticalMethod: 'kalinin-1987-peak',
      q_min_method: 'dhir-purohit',
      leidenfrostMethod: 'carbajo',
    }, 'K');
    expect(rows.find((row) => row.key === 'qCrit')?.value).toContain('Lienhard–Dhir');
    expect(rows.find((row) => row.key === 'peakWall')?.value).toContain('Kalinin 1987');
    expect(rows.find((row) => row.key === 'qMin')?.value).toContain('Dhir & Purohit');
    expect(rows.find((row) => row.key === 'leidenfrost')?.value).toContain('Carbajo');
  });
});
