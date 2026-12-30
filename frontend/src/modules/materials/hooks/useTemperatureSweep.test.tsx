import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { appSettingsStore } from '@/shared/settings';
import { toTemperatureGrid } from '../mappers/temperature-grid.mapper';
import { useTemperatureSweep } from './useTemperatureSweep';

const INITIAL = { mode: 'range', unit: 'C', value: 500, from: 0, to: 1000, step: 500 } as const;

describe('useTemperatureSweep', () => {
  afterEach(() => appSettingsStore.set({ temperatureUnit: 'C' }));

  it('changes the application unit from the switch and keeps the temperatures', () => {
    const { result } = renderHook(() => useTemperatureSweep(INITIAL));
    const grid = toTemperatureGrid(result.current[0]);
    act(() => result.current[1]({ ...result.current[0], unit: 'K', from: 273, to: 1273 }));
    expect(appSettingsStore.get().temperatureUnit).toBe('K');
    expect(result.current[0]).toMatchObject({ unit: 'K', from: 273.15, to: 1273.15, step: 500 });
    expect(toTemperatureGrid(result.current[0])).toEqual(grid);
  });

  it('follows a unit changed elsewhere and stores what is typed in it', () => {
    const { result } = renderHook(() => useTemperatureSweep(INITIAL));
    act(() => appSettingsStore.set({ temperatureUnit: 'K' }));
    act(() => result.current[1]((current) => ({ ...current, from: 300 })));
    act(() => appSettingsStore.set({ temperatureUnit: 'C' }));
    expect(result.current[0].from).toBe(26.85);
  });
});
