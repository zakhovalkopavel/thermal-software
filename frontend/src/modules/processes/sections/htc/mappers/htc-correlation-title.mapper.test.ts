import { describe, expect, it } from 'vitest';
import { htcCorrelationTitle } from './htc-correlation-title.mapper';

describe('htc › correlation-title', () => {
  it('returns the catalogue title for a known key', () => {
    expect(
      htcCorrelationTitle('churchill_chu', [{ name: 'churchill_chu', title: 'Churchill–Chu' }]),
    ).toBe('Churchill–Chu');
  });

  it('falls back to the key when the catalogue has no title', () => {
    expect(htcCorrelationTitle('churchill_chu', [{ name: 'churchill_chu' }])).toBe('churchill_chu');
    expect(htcCorrelationTitle('missing', [])).toBe('missing');
  });
});
