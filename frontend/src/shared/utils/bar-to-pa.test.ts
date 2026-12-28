import { describe, expect, it } from 'vitest';
import { barToPa } from './bar-to-pa';

describe('shared › bar-to-pa', () => {
  it('multiplies by 100 000 Pa', () => {
    expect(barToPa(1)).toBe(100_000);
    expect(barToPa(1.01325)).toBeCloseTo(101_325, 8);
  });
});
