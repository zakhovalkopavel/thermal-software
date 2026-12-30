import { PRESSURE_UNITS } from '@/shared/units/constants/pressure-units.constants';
import { TEMPERATURE_UNITS } from '@/shared/units/constants/temperature-units.constants';
import { APP_SETTINGS_DEFAULTS } from '../constants/app-settings-defaults.constants';
import { APP_SETTINGS_STORAGE } from '../constants/app-settings-storage.constants';
import type { AppSettings } from '../types/app-settings.type';
import type { PressureUnit } from '../types/pressure-unit.type';
import type { TemperatureUnit } from '../types/temperature-unit.type';

function parse(json: string | null): Record<string, unknown> | null {
  try {
    return json ? (JSON.parse(json) as Record<string, unknown> | null) : null;
  } catch {
    return null;
  }
}

/** Settings from the stored JSON; an unknown version or an invalid field falls back to the default. */
export function readStoredSettings(json: string | null): AppSettings {
  const stored = parse(json);
  if (stored?.version !== APP_SETTINGS_STORAGE.version) return APP_SETTINGS_DEFAULTS;
  const { temperatureUnit, pressureUnit } = stored;
  return {
    temperatureUnit: Object.keys(TEMPERATURE_UNITS).includes(String(temperatureUnit))
      ? (temperatureUnit as TemperatureUnit)
      : APP_SETTINGS_DEFAULTS.temperatureUnit,
    pressureUnit: Object.keys(PRESSURE_UNITS).includes(String(pressureUnit))
      ? (pressureUnit as PressureUnit)
      : APP_SETTINGS_DEFAULTS.pressureUnit,
  };
}
