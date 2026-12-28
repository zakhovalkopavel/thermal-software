import { describe, expect, it } from 'vitest';
import { paToBar } from './pa-to-bar';

describe('shared › pa-to-bar', () => {
  it('divides by 100 000 Pa', () => {
    expect(paToBar(100_000)).toBe(1);
    expect(paToBar(101_325)).toBeCloseTo(1.01325, 8);
  });
});
