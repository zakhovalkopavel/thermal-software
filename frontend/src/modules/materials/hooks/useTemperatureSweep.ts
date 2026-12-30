import { useCallback, useMemo, useState } from 'react';
import { appSettingsStore, useAppSettings } from '@/shared/settings';
import { convertTemperatureSweep } from '../mappers/convert-temperature-sweep.mapper';
import type { TemperatureSweep } from '../types/temperature-sweep.type';

type SweepUpdate = TemperatureSweep | ((current: TemperatureSweep) => TemperatureSweep);

/**
 * Temperature sweep of a form, kept in K and shown in the application unit. An update with another
 * `unit` comes from the °C/K switch: it changes the application setting, not the temperatures.
 */
export function useTemperatureSweep(
  initial: TemperatureSweep,
): [TemperatureSweep, (update: SweepUpdate) => void] {
  const { temperatureUnit } = useAppSettings();
  const [kelvin, setKelvin] = useState(() => convertTemperatureSweep(initial, 'K'));
  const sweep = useMemo(() => convertTemperatureSweep(kelvin, temperatureUnit), [kelvin, temperatureUnit]);

  const setSweep = useCallback((update: SweepUpdate) => {
    const unit = appSettingsStore.get().temperatureUnit;
    if (typeof update !== 'function' && update.unit !== unit) {
      appSettingsStore.set({ temperatureUnit: update.unit });
      return;
    }
    setKelvin((current) => {
      const shown = convertTemperatureSweep(current, unit);
      const next = typeof update === 'function' ? update(shown) : update;
      return next === shown ? current : convertTemperatureSweep(next, 'K');
    });
  }, []);

  return [sweep, setSweep];
}
