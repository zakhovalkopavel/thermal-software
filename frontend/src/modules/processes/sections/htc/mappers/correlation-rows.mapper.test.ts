import { describe, expect, it } from 'vitest';
import { dimensionlessResult } from '../../../../../../tests/fixtures/inputs/dimensionless-result';
import { toCorrelationRows } from './correlation-rows.mapper';

describe('htc › correlation-rows', () => {
  it('scales h by Nu from the used correlation and marks it', () => {
    const rows = toCorrelationRows(
      dimensionlessResult({
        Nu: 40,
        h_W_m2K: 64,
        allCorrelations: {
          gnielinski: { Nu: 40, rangeValid: true },
          dittus_boelter: { Nu: 44, rangeValid: true },
          transitional: { Nu: 30, rangeValid: false, warning: 'Re above range' },
        },
      }),
    );
    expect(rows).toEqual([
      { name: 'gnielinski', title: 'gnielinski', Nu: 40, h_W_m2K: 64, rangeValid: true, warning: undefined, used: true },
      { name: 'dittus_boelter', title: 'dittus_boelter', Nu: 44, h_W_m2K: expect.closeTo(70.4), rangeValid: true, warning: undefined, used: false },
      { name: 'transitional', title: 'transitional', Nu: 30, h_W_m2K: expect.closeTo(48), rangeValid: false, warning: 'Re above range', used: false },
    ]);
  });

  it('is empty without a comparison and gives h = 0 when Nu = 0', () => {
    expect(toCorrelationRows(dimensionlessResult())).toEqual([]);
    const [row] = toCorrelationRows(dimensionlessResult({ Nu: 0, allCorrelations: { mills: { Nu: 3.66, rangeValid: true } } }));
    expect(row.h_W_m2K).toBe(0);
  });

  it('sorts the form selection first, then ranked in-range keys, then out-of-range keys', () => {
    const rows = toCorrelationRows(
      dimensionlessResult({
        Nu: 40,
        h_W_m2K: 64,
        correlation: 'gnielinski',
        preferredRequested: 'dittus_boelter',
        correlations: [
          { name: 'dittus_boelter', rank: 1, rangeValid: true, auto: false },
          { name: 'gnielinski', rank: 2, rangeValid: true, auto: true },
          { name: 'transitional', rank: 3, rangeValid: false, auto: false },
        ],
        allCorrelations: {
          transitional: { Nu: 30, rangeValid: false, warning: 'Re above range' },
          gnielinski: { Nu: 40, rangeValid: true },
          dittus_boelter: { Nu: 44, rangeValid: true },
        },
      }),
    );
    expect(rows.map((row) => row.name)).toEqual(['dittus_boelter', 'gnielinski', 'transitional']);
  });

  it('scales comparison h from convection h when radiation is included in the combined coefficient', () => {
    const [row] = toCorrelationRows(
      dimensionlessResult({
        Nu: 40,
        h_W_m2K: 80,
        h_conv_W_m2K: 64,
        allCorrelations: { gnielinski: { Nu: 40, rangeValid: true } },
      }),
    );
    expect(row.h_W_m2K).toBe(64);
  });
});
