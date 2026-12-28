import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { convertHtcDraftTemperatureUnit } from './convert-htc-draft-temperature-unit.mapper';
import { htcSiToDisplay } from './htc-si-to-display.mapper';

describe('htc › convert draft temperature unit', () => {
  it('rounds kelvin defaults to integer °C and stores the matching kelvin', () => {
    const next = convertHtcDraftTemperatureUnit(HTC_DEFAULTS.draft, 'C');
    expect(htcSiToDisplay('T_fluid_K', next.values.T_fluid_K, { temperature: 'C', pressure: 'Pa' })).toBe(927);
    expect(htcSiToDisplay('T_surface_K', next.values.T_surface_K, { temperature: 'C', pressure: 'Pa' })).toBe(527);
    expect(next.values.T_fluid_K).toBe(1200.15);
    expect(next.values.T_surface_K).toBe(800.15);
  });

  it('rounds stored kelvin to an integer when the form switches to K', () => {
    const next = convertHtcDraftTemperatureUnit(
      {
        ...HTC_DEFAULTS.draft,
        values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 293.15, T_surface_K: 313.15 },
        comparisonTemperature_K: 298.6,
        condensation: { ...HTC_DEFAULTS.draft.condensation, T_sat_K: 373.15 },
      },
      'K',
    );
    expect(next.values.T_fluid_K).toBe(293);
    expect(next.values.T_surface_K).toBe(313);
    expect(next.comparisonTemperature_K).toBe(299);
    expect(next.condensation.T_sat_K).toBe(373);
    expect(next.values.w_m_s).toBe(5);
  });
});
