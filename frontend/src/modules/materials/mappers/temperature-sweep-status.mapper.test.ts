import { describe, expect, it } from 'vitest';
import { toTemperatureSweepStatus } from './temperature-sweep-status.mapper';

const RANGE = { mode: 'range' as const, unit: 'C' as const, value: null, from: 0, to: 1000, step: 1 };

describe('materials › temperature-sweep-status', () => {
  it('reports the point count when within the limit', () => {
    expect(toTemperatureSweepStatus({ ...RANGE, step: 50 }, 100)).toEqual({
      text: '21 points',
      severity: 'info',
    });
  });

  it('warns and describes the auto-step when over the limit', () => {
    const status = toTemperatureSweepStatus(RANGE, 100);
    expect(status?.severity).toBe('warning');
    expect(status?.text).toContain('1001 points');
    expect(status?.text).toContain('limit 100');
    expect(status?.text).toContain('Using step');
    expect(status?.text).toContain('100 points');
  });

  it('reports field errors', () => {
    expect(toTemperatureSweepStatus({ ...RANGE, step: null })).toMatchObject({ severity: 'error' });
    expect(toTemperatureSweepStatus({ ...RANGE, step: 0 })).toMatchObject({ severity: 'error' });
    expect(toTemperatureSweepStatus({ ...RANGE, from: 200, to: 100 })).toMatchObject({ severity: 'error' });
  });
});
