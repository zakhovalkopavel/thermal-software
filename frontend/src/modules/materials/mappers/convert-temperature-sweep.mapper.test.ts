import { describe, expect, it } from 'vitest';
import { convertTemperatureSweep } from './convert-temperature-sweep.mapper';

const SWEEP = { mode: 'range', unit: 'C', value: null, from: 0, to: 1000, step: 100 } as const;

describe('convertTemperatureSweep', () => {
  it('converts the temperatures without rounding and keeps the step', () => {
    const kelvin = convertTemperatureSweep(SWEEP, 'K');
    expect(kelvin).toEqual({ ...SWEEP, unit: 'K', from: 273.15, to: 1273.15 });
    expect(convertTemperatureSweep(kelvin, 'C')).toEqual(SWEEP);
  });
});
