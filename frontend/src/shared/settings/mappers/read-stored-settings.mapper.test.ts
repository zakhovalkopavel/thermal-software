import { describe, expect, it } from 'vitest';
import { APP_SETTINGS_DEFAULTS } from '../constants/app-settings-defaults.constants';
import { readStoredSettings } from './read-stored-settings.mapper';

describe('readStoredSettings', () => {
  it('starts with °C and bar', () => {
    expect(readStoredSettings(null)).toEqual({ temperatureUnit: 'C', pressureUnit: 'bar' });
  });

  it('reads stored units and replaces an invalid field by its default', () => {
    expect(readStoredSettings('{"version":1,"temperatureUnit":"K","pressureUnit":"atm"}')).toEqual({
      temperatureUnit: 'K',
      pressureUnit: 'atm',
    });
    expect(readStoredSettings('{"version":1,"temperatureUnit":"K","pressureUnit":"psi"}')).toEqual({
      temperatureUnit: 'K',
      pressureUnit: 'bar',
    });
  });

  it.each(['not json', 'null', '{"version":2,"temperatureUnit":"K"}'])('ignores %s', (json) => {
    expect(readStoredSettings(json)).toEqual(APP_SETTINGS_DEFAULTS);
  });
});
