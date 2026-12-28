import { describe, expect, it } from 'vitest';
import { htcDisplayFields } from './htc-display-fields.mapper';

describe('htc › display-fields', () => {
  it('keeps the kelvin floor on temperature fields', () => {
    const [field] = htcDisplayFields(
      [{ key: 'T_fluid_K', label: 'Fluid temperature', unit: 'K', min: 1 }],
      { temperature: 'K', pressure: 'Pa' },
    );
    expect(field.min).toBe(1);
    expect(field.unit).toBe('K');
  });

  it('converts the kelvin floor so Celsius accepts negative temperatures', () => {
    const [field] = htcDisplayFields(
      [{ key: 'T_fluid_K', label: 'Fluid temperature', unit: 'K', min: 1 }],
      { temperature: 'C', pressure: 'Pa' },
    );
    expect(field.min).toBe(-272.15);
    expect(field.unit).toBe('°C');
  });
});
