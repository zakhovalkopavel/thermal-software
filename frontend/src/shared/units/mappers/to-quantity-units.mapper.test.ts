import { describe, expect, it } from 'vitest';
import { toQuantityUnits } from './to-quantity-units.mapper';

describe('toQuantityUnits', () => {
  it('converts temperatures with the offset and differences without it', () => {
    const units = toQuantityUnits({ temperatureUnit: 'C', pressureUnit: 'bar' });
    expect(units.temperature.symbol).toBe('°C');
    expect(units.temperature.toDisplay(1273.15)).toBe(1000);
    expect(units.temperature.fromInput(25)).toBe(298.15);
    expect(units.temperatureDelta.toDisplay(50)).toBe(50);
  });

  it.each([
    ['bar', 1.01325],
    ['Pa', 101325],
    ['atm', 1],
  ] as const)('shows 101325 Pa in %s and reads it back', (pressureUnit, shown) => {
    const { pressure } = toQuantityUnits({ temperatureUnit: 'K', pressureUnit });
    expect(pressure.toDisplay(101325)).toBe(shown);
    expect(pressure.fromInput(shown)).toBe(101325);
  });
});
