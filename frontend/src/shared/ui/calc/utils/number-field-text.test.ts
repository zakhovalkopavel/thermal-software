import { describe, expect, it } from 'vitest';
import { NumberFieldText } from './number-field-text';

describe('calc › NumberFieldText', () => {
  it('keeps an in-progress decimal point', () => {
    expect(NumberFieldText.accepts('0.')).toBe(true);
    expect(NumberFieldText.incomplete('0.')).toBe(true);
    expect(NumberFieldText.parse('0.')).toBe(0);
  });

  it('parses a point or a comma', () => {
    expect(NumberFieldText.parse('0.02')).toBe(0.02);
    expect(NumberFieldText.parse('0,02')).toBe(0.02);
    expect(NumberFieldText.parse('.5')).toBe(0.5);
  });

  it('rejects letters', () => {
    expect(NumberFieldText.accepts('0.02a')).toBe(false);
  });
});
