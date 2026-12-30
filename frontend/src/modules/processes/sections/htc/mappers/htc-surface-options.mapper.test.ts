import { describe, expect, it } from 'vitest';
import { recordedResponse } from '../../../../../../tests/setup/recorded-response';
import type { MetalSummary } from '../../../../materials/types/metal-summary.type';
import type { RefractoryProductSummary } from '../../../../materials/types/refractory-product-summary.type';
import type { SolidConductorSummary } from '../../../../materials/types/solid-conductor-summary.type';
import { HTC_SURFACE_LIST } from '../constants/htc-surface-list.constants';
import { htcSurfaceOptions } from './htc-surface-options.mapper';

const METALS = recordedResponse<MetalSummary[]>('GET /metals/list');
const REFRACTORIES = recordedResponse<RefractoryProductSummary[]>('GET /refractory/refractories');

const metal = (materialId: string, name: string): MetalSummary => ({
  materialId,
  name,
  description: name,
});

const solid = (compoundId: string, name: string, formula: string): SolidConductorSummary => ({
  compoundId,
  name,
  formula,
  group: formula,
  elemental: true,
  canComputeDiffusivity: true,
});

const SOLIDS: SolidConductorSummary[] = [
  solid('copper', 'copper', 'Cu'),
  solid('nickel', 'nickel', 'Ni'),
  solid('silver', 'silver', 'Ag'),
  solid('platinum', 'platinum', 'Pt'),
  solid('lead', 'lead', 'Pb'),
  solid('aluminum', 'aluminum', 'Al'),
  solid('magnesium', 'magnesium', 'Mg'),
  solid('sodium', 'sodium', 'Na'),
  solid('silicon', 'silicon', 'Si'),
  solid('Carbon_1', 'Carbon', 'C'),
  { compoundId: 'magnesium_oxide', name: 'magnesium oxide', formula: 'MgO', group: 'Mg', elemental: false, canComputeDiffusivity: true },
];

const COPPER_ALLOYS: MetalSummary[] = [
  metal('cartridge_brass', 'Cartridge brass'),
  metal('commercial_bronze', 'Commercial bronze'),
  metal('phosphor_gear_bronze', 'Phosphor gear bronze'),
  metal('nichrome', 'Nichrome'),
];

const SHORT_METALS: MetalSummary[] = [
  ...METALS,
  metal('aisi-316', '316'),
  metal('sae-1018', '1018'),
  metal('sae-1078', '1078'),
  metal('4130', '4130'),
];

describe('htc › surface options', () => {
  const options = htcSurfaceOptions({
    metals: SHORT_METALS,
    copperAlloys: COPPER_ALLOYS,
    solids: SOLIDS,
    refractories: REFRACTORIES,
  });
  const ids = options.map((item) => item.id);

  it('keeps the 21 documented walls in order', () => {
    expect(ids).toEqual([...HTC_SURFACE_LIST.ids]);
    expect(options.find((item) => item.id === 'aisi_304')?.label).toBe('Stainless steel');
    expect(options.find((item) => item.id === 'sae-1078')?.label).toBe('High carbon steel');
    expect(options.find((item) => item.id === 'cartridge_brass')?.label).toBe('Brass');
    expect(options.find((item) => item.id === 'commercial_bronze')?.label).toBe('Bronze');
    expect(options.find((item) => item.id === 'chamotte_solid')?.label).toBe('Chamotte');
    expect(options.find((item) => item.id === 'mullite_2300')?.label).toBe('Mullite');
    expect(options.find((item) => item.id === 'quartz_2000')?.label).toBe('Silica');
    expect(options.find((item) => item.id === 'alumina_2500')?.label).toBe('Corundum');
    expect(options.find((item) => item.id === 'silicon_carbide')?.label).toBe('Silicon carbide');
    expect(options.find((item) => item.id === 'Carbon_1')?.label).toBe('Graphite');
  });

  it('drops other alloys, reactive metals, metalloids, oxides and lightweight refractories', () => {
    expect(ids).not.toContain('4130');
    expect(ids).not.toContain('magnesium');
    expect(ids).not.toContain('sodium');
    expect(ids).not.toContain('silicon');
    expect(ids).not.toContain('magnesium_oxide');
    expect(ids).not.toContain('chamotte_1300');
  });

  it('lets a search for brass or copper match the stored ids', () => {
    expect(options.find((item) => item.id === 'cartridge_brass')?.search.toLowerCase()).toContain('brass');
    expect(options.find((item) => item.id === 'copper')?.search.toLowerCase()).toContain('copper');
  });
});
