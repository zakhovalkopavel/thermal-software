import { describe, expect, it } from 'vitest';
import { toQuantityUnits } from '@/shared/units';
import { toPhaseBoundsHint } from './phase-bounds-hint.mapper';

const bounds = {
  capable: true,
  Tmin_K: 459.26,
  Tmax_K: 463.15,
  P_Pa: 200000,
  meltingPoint_K: 267.04,
  boilingPoint_K: 459.26,
  boilingPointSource: 'vaporPressure' as const,
  decompositionTemperature_K: 463.15,
  estimatedDecompositionTemperature_K: null,
};

describe('toPhaseBoundsHint', () => {
  it('writes the limits of the state in the chosen units', () => {
    const units = toQuantityUnits({ temperatureUnit: 'C', pressureUnit: 'bar' });
    expect(toPhaseBoundsHint('gas', bounds, units)).toBe('Tb 186.1 °C at 2 bar · Td 190.0 °C');
    expect(toPhaseBoundsHint('solid', bounds, toQuantityUnits({ temperatureUnit: 'K', pressureUnit: 'Pa' }))).toBe(
      'Tm 267.0 K · Td 463.1 K',
    );
    expect(toPhaseBoundsHint('gas', undefined, units)).toBeNull();
  });
});
