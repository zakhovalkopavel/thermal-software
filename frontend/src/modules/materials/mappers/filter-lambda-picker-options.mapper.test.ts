import { describe, expect, it } from 'vitest';
import { filterLambdaPickerOptions } from './filter-lambda-picker-options.mapper';
import type { MaterialPickerOption } from '../types/material-picker-option.type';

describe('materials › filter-lambda-picker-options', () => {
  const options: MaterialPickerOption[] = [
    {
      kind: 'metal',
      id: 'no-lambda',
      label: 'No λ',
      groupLabel: 'Steels',
      hasThermalConductivity: false,
    },
    {
      kind: 'metal',
      id: 'narrow',
      label: 'Narrow',
      groupLabel: 'Steels',
      hasThermalConductivity: true,
    },
    {
      kind: 'pure-metal',
      id: 'aluminum',
      label: 'aluminum',
      groupLabel: 'Metals',
      hasThermalConductivity: true,
    },
  ];

  it('hides only materials with no λ', () => {
    expect(filterLambdaPickerOptions(options).map((option) => option.id)).toEqual([
      'narrow',
      'aluminum',
    ]);
  });
});
