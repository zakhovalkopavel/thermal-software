import { describe, expect, it } from 'vitest';
import { celsiusToKelvin } from '@/shared/utils/celsius-to-kelvin';
import { applyGasTemperatureBounds } from './apply-gas-temperature-bounds.mapper';
import type { TemperatureSweep } from '../types/temperature-sweep.type';

describe('applyGasTemperatureBounds', () => {
  it('raises single-T below Tb(P) up to the boiling point', () => {
    const sweep: TemperatureSweep = {
      mode: 'single',
      unit: 'K',
      value: 250,
      from: null,
      to: null,
      step: null,
    };
    expect(applyGasTemperatureBounds(sweep, { Tmin_K: 373.15, Tmax_K: 5000 }).value).toBe(373.15);
  });

  it('raises a range start above Tb and leaves the ceiling alone without clampMax', () => {
    const sweep: TemperatureSweep = {
      mode: 'range',
      unit: 'K',
      value: null,
      from: 200,
      to: 6000,
      step: 50,
    };
    const next = applyGasTemperatureBounds(sweep, { Tmin_K: 373.15, Tmax_K: 1500 });
    expect(next.from).toBe(373.15);
    expect(next.to).toBe(6000);
  });

  it('ceils °C floors so the round-trip stays at or above Tmin', () => {
    const sweep: TemperatureSweep = {
      mode: 'range',
      unit: 'C',
      value: null,
      from: -50,
      to: 1000,
      step: 50,
    };
    const next = applyGasTemperatureBounds(sweep, { Tmin_K: 373.15, Tmax_K: 1000 });
    expect(next.from).toBe(100);
    expect(celsiusToKelvin(next.from!)).toBeGreaterThanOrEqual(373.15 - 1e-9);
    expect(next.to).toBe(1000);
  });

  it('clamps both ends when clampMax is set', () => {
    const sweep: TemperatureSweep = {
      mode: 'range',
      unit: 'K',
      value: null,
      from: 200,
      to: 2000,
      step: 50,
    };
    const next = applyGasTemperatureBounds(
      sweep,
      { Tmin_K: 1111, Tmax_K: 1162 },
      { clampMax: true },
    );
    expect(next.from).toBe(1111);
    expect(next.to).toBe(1162);
  });

  it('resets to a °C interval that round-trips inside [Tm, Tb]', () => {
    const sweep: TemperatureSweep = {
      mode: 'range',
      unit: 'C',
      value: null,
      from: 1465,
      to: 1465,
      step: 50,
    };
    const bounds = { Tmin_K: 1073.8, Tmax_K: 1738.15 };
    const next = applyGasTemperatureBounds(sweep, bounds, { resetInterval: true });
    expect(next.from).toBe(801);
    expect(next.to).toBe(1465);
    expect(celsiusToKelvin(next.from!)).toBeGreaterThanOrEqual(bounds.Tmin_K - 1e-9);
    expect(celsiusToKelvin(next.to!)).toBeLessThanOrEqual(bounds.Tmax_K + 1e-9);
  });

  it('floors °C Tmax so auto-set solid range stays at or below Tm', () => {
    const sweep: TemperatureSweep = {
      mode: 'range',
      unit: 'C',
      value: null,
      from: 932,
      to: 932,
      step: 50,
    };
    const bounds = { Tmin_K: 200, Tmax_K: 1073.8 };
    const next = applyGasTemperatureBounds(sweep, bounds, { resetInterval: true });
    expect(next.from).toBe(-73);
    expect(next.to).toBe(800);
    expect(celsiusToKelvin(next.from!)).toBeGreaterThanOrEqual(bounds.Tmin_K - 1e-9);
    expect(celsiusToKelvin(next.to!)).toBeLessThanOrEqual(bounds.Tmax_K + 1e-9);
  });
});
