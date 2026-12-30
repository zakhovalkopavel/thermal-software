import { describe, expect, it } from 'vitest';
import { splitHtcRankedCorrelations } from './htc-ranked-correlation-split.mapper';

const RANKED = [
  { name: 'gnielinski', rank: 1, rangeValid: true, auto: true },
  { name: 'bhatti_shah_rough', rank: 2, rangeValid: true, auto: false },
  { name: 'dittus_boelter', rank: 3, rangeValid: true, auto: false },
  { name: 'mills', rank: 4, rangeValid: false, auto: false },
];

describe('htc › ranked-correlation-split', () => {
  it('keeps Auto visible and collapses the rest', () => {
    const split = splitHtcRankedCorrelations(RANKED, {});
    expect(split.visible.map((item) => item.name)).toEqual(['gnielinski']);
    expect(split.collapsed.map((item) => item.name)).toEqual([
      'bhatti_shah_rough',
      'dittus_boelter',
      'mills',
    ]);
  });

  it('keeps the preferred key and keys selected to compare visible', () => {
    const split = splitHtcRankedCorrelations(
      [
        { name: 'dittus_boelter', rank: 1, rangeValid: true, auto: false },
        { name: 'gnielinski', rank: 2, rangeValid: true, auto: true },
        { name: 'mills', rank: 3, rangeValid: false, auto: false },
      ],
      { preferredCorrelation: 'dittus_boelter', compareKeys: ['gnielinski'] },
    );
    expect(split.visible.map((item) => item.name)).toEqual(['dittus_boelter', 'gnielinski']);
    expect(split.collapsed.map((item) => item.name)).toEqual(['mills']);
  });

  it('shows every ranked key when compare-all is on', () => {
    const split = splitHtcRankedCorrelations(RANKED, { compareAll: true });
    expect(split.visible).toHaveLength(4);
    expect(split.collapsed).toEqual([]);
  });
});
