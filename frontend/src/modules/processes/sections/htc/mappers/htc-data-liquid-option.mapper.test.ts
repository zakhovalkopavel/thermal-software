import { describe, expect, it } from 'vitest';
import { htcDataLiquidOption } from './htc-data-liquid-option.mapper';

describe('htcDataLiquidOption', () => {
  it('turns a measured liquid into a picker entry', () => {
    expect(htcDataLiquidOption({
      compoundId: 'acetone', name: 'acetone', formula: 'C3H6O', displayFormula: 'C3H6O', cas: '67-64-1', sets: { nucleate: 1 }, points: 57,
    })).toEqual({
      source: 'compound', id: 'acetone', label: 'acetone', formula: 'C3H6O', displayFormula: 'C3H6O', cas: '67-64-1',
    });
  });
});
