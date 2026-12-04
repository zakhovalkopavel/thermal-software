import { describe, expect, it } from 'vitest';
import { filterDiffusivityPickerOptions } from './filter-diffusivity-picker-options.mapper';
import type { MaterialPickerOption } from '../types/material-picker-option.type';

describe('materials › filter-diffusivity-picker-options', () => {
  const options: MaterialPickerOption[] = [
    {
      kind: 'metal',
      id: 'lambda-only',
      label: 'λ only',
      groupLabel: 'Steels',
      canComputeDiffusivity: false,
      lambdaRange_K: { min: 300, max: 800 },
    },
    {
      kind: 'metal',
      id: 'narrow',
      label: 'Narrow λ',
      groupLabel: 'Steels',
      canComputeDiffusivity: true,
      lambdaRange_K: { min: 300, max: 500 },
    },
    {
      kind: 'pure-metal',
      id: 'aluminum',
      label: 'aluminum',
      groupLabel: 'Metals',
      canComputeDiffusivity: true,
      lambdaRange_K: { min: 200, max: 934 },
    },
    {
      kind: 'other-solid',
      id: 'no-range',
      label: 'No λ window',
      groupLabel: 'Other solids',
      canComputeDiffusivity: true,
    },
  ];

  it('requires standard ρ/Cp and keeps all when no temperature is set', () => {
    expect(filterDiffusivityPickerOptions(options).map((option) => option.id)).toEqual([
      'narrow',
      'aluminum',
      'no-range',
    ]);
  });

  it('locks the list to materials whose λ window covers the selected temperature', () => {
    expect(filterDiffusivityPickerOptions(options, 600).map((option) => option.id)).toEqual([
      'aluminum',
    ]);
    expect(filterDiffusivityPickerOptions(options, 400).map((option) => option.id)).toEqual([
      'narrow',
      'aluminum',
    ]);
  });
});
