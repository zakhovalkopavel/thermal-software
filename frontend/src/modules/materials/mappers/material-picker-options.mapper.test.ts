import { describe, expect, it } from 'vitest';
import { recordedResponse } from '../../../../tests/setup/recorded-response';
import type { GasListEntry } from '../types/gas-list-entry.type';
import type { MaterialCategory } from '../types/material-category.type';
import type { MetalSummary } from '../types/metal-summary.type';
import type { RefractoryProductSummary } from '../types/refractory-product-summary.type';
import type { SolidConductorSummary } from '../types/solid-conductor-summary.type';
import { toMaterialPickerOptions } from './material-picker-options.mapper';

const METALS = recordedResponse<MetalSummary[]>('GET /metals/list');
const REFRACTORIES = recordedResponse<RefractoryProductSummary[]>('GET /refractory/refractories');
const GASES = recordedResponse<GasListEntry[]>('GET /thermodynamics/fluid/list');
const CATEGORIES = recordedResponse<MaterialCategory[]>('GET /refractory/material-categories');

const SOLID_CONDUCTORS: SolidConductorSummary[] = [
  {
    compoundId: 'aluminum',
    name: 'aluminum',
    formula: 'Al',
    group: 'Al',
    elemental: true,
    canComputeDiffusivity: true,
  },
  {
    compoundId: 'magnesium_oxide',
    name: 'magnesium oxide',
    formula: 'MgO',
    group: 'Mg',
    elemental: false,
    canComputeDiffusivity: true,
  },
];

describe('materials › material-picker-options', () => {
  it('maps metals under Steels & alloys (sorted by group then name)', () => {
    const options = toMaterialPickerOptions({ kind: 'metal', data: METALS });
    const aisi = options.find((option) => option.id === 'aisi_304');
    expect(aisi).toMatchObject({
      kind: 'metal',
      id: 'aisi_304',
      label: 'AISI 304 stainless steel',
    });
    expect(aisi?.groupLabel.startsWith('Steels & alloys')).toBe(true);
    expect(options[0].groupLabel.startsWith('Steels & alloys')).toBe(true);
  });

  it('maps refractories with their group in the group label', () => {
    const options = toMaterialPickerOptions({ kind: 'refractory', data: REFRACTORIES });
    expect(options).toHaveLength(REFRACTORIES.length);
    expect([...new Set(options.map((option) => option.groupLabel))]).toMatchInlineSnapshot(`
      [
        "Insulation",
        "Refractories · Chamotte",
        "Refractories · Mullite",
        "Refractories · Quartz",
        "Refractories · Alumina",
        "Refractories · Carbide",
      ]
    `);
  });

  it('shows the gas formula only when it differs from the name', () => {
    const options = toMaterialPickerOptions({ kind: 'gas', data: GASES });
    expect(options.slice(0, 3).map((option) => option.label)).toMatchInlineSnapshot(`
      [
        "Argon (Ar)",
        "Nitrogen (N2)",
        "Oxygen (O2)",
      ]
    `);
  });

  it('filters library categories by group', () => {
    const options = toMaterialPickerOptions({ kind: 'library', data: CATEGORIES }, ['oxide']);
    expect(new Set(options.map((option) => option.groupLabel))).toEqual(new Set(['Oxides']));
    expect(options.every((option) => option.kind === 'library')).toBe(true);
  });

  it('keeps every library material without a filter', () => {
    const total = CATEGORIES.reduce((sum, category) => sum + category.materials.length, 0);
    expect(toMaterialPickerOptions({ kind: 'mix-component', data: CATEGORIES })).toHaveLength(total);
  });

  it('splits solid conductors into Metals and Other solids groups', () => {
    const metals = toMaterialPickerOptions({ kind: 'pure-metal', data: SOLID_CONDUCTORS });
    const others = toMaterialPickerOptions({ kind: 'other-solid', data: SOLID_CONDUCTORS });
    expect(metals).toEqual([
      expect.objectContaining({
        kind: 'pure-metal',
        id: 'aluminum',
        groupLabel: 'Metals',
        canComputeDiffusivity: true,
      }),
    ]);
    expect(others).toEqual([
      expect.objectContaining({
        kind: 'other-solid',
        id: 'magnesium_oxide',
        groupLabel: 'Other solids',
        canComputeDiffusivity: true,
      }),
    ]);
  });

  it('marks refractories as unable to compute diffusivity', () => {
    const options = toMaterialPickerOptions({ kind: 'refractory', data: REFRACTORIES });
    expect(options.every((option) => option.canComputeDiffusivity === false)).toBe(true);
  });
});
