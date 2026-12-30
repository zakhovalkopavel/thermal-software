import { describe, expect, it } from 'vitest';
import { formatHtcRankedCorrelation } from './format-htc-ranked-correlation.mapper';

describe('htc › format-ranked-correlation', () => {
  it('marks Auto and out-of-range keys', () => {
    expect(formatHtcRankedCorrelation({ name: 'gnielinski', rank: 1, rangeValid: true, auto: true }, 'Gnielinski')).toBe(
      '1. Gnielinski (Auto)',
    );
    expect(formatHtcRankedCorrelation({ name: 'mills', rank: 13, rangeValid: false, auto: false }, 'Mills')).toBe(
      '13. Mills · out of range',
    );
  });
});
