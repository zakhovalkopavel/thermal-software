import type { MetalSummary } from '../../../../materials/types/metal-summary.type';
import type { RefractoryProductSummary } from '../../../../materials/types/refractory-product-summary.type';
import type { SolidConductorSummary } from '../../../../materials/types/solid-conductor-summary.type';
import { HTC_SURFACE_FILTER } from '../constants/htc-surface-filter.constants';
import { HTC_SURFACE_LABELS } from '../constants/htc-surface-labels.constants';
import { HTC_SURFACE_LIST } from '../constants/htc-surface-list.constants';
import type { HtcSurfaceOption } from '../types/htc-surface-option.type';
import { htcDenseRefractories } from './htc-dense-refractories.mapper';

/** The 21 HTC surface walls, in the documented order. */
export function htcSurfaceOptions(input: {
  metals: MetalSummary[];
  copperAlloys: MetalSummary[];
  solids: SolidConductorSummary[];
  refractories: RefractoryProductSummary[];
}): HtcSurfaceOption[] {
  const alloys = input.metals.map((item) => option({
    kind: 'metal',
    source: 'alloy',
    id: item.materialId,
    label: labelOf(item.materialId, item.name),
    groupLabel: HTC_SURFACE_FILTER.groups.alloy,
    extra: `${item.materialId} ${item.description} ${item.group ?? ''} ${item.family ?? ''}`,
    meltingPoint_K: item.meltingPoint_K,
  }));
  const copperAlloys = input.copperAlloys.map((item) => option({
    kind: 'metal',
    source: 'copper-alloy',
    id: item.materialId,
    label: labelOf(item.materialId, item.name),
    groupLabel: HTC_SURFACE_FILTER.groups.copperAlloy,
    extra: `${item.materialId} ${item.description}`,
    meltingPoint_K: item.meltingPoint_K,
  }));
  const metals = input.solids.map((item) => option({
    kind: 'metal',
    source: 'pure-metal',
    id: item.compoundId,
    label: labelOf(item.compoundId, item.name),
    groupLabel: HTC_SURFACE_FILTER.groups.pureMetal,
    extra: `${item.compoundId} ${item.formula}`,
  }));
  const refractories = htcDenseRefractories(input.refractories).map((item) => option({
    kind: 'refractory',
    source: 'refractory',
    id: item.materialId,
    label: labelOf(item.materialId, item.name),
    groupLabel: HTC_SURFACE_FILTER.groups.refractory,
    extra: item.materialId,
  }));
  const byId = new Map([...alloys, ...copperAlloys, ...metals, ...refractories].map((item) => [item.id, item]));
  return HTC_SURFACE_LIST.ids.flatMap((id) => {
    const item = byId.get(id);
    return item ? [item] : [];
  });
}

function labelOf(id: string, fallback: string): string {
  return HTC_SURFACE_LABELS[id] ?? fallback;
}

function option(input: {
  kind: HtcSurfaceOption['kind'];
  source: HtcSurfaceOption['source'];
  id: string;
  label: string;
  groupLabel: string;
  extra: string;
  meltingPoint_K?: number | null;
}): HtcSurfaceOption {
  return {
    kind: input.kind,
    source: input.source,
    id: input.id,
    label: input.label,
    groupLabel: input.groupLabel,
    search: `${input.label} ${input.id} ${input.extra} ${input.groupLabel}`,
    ...(input.meltingPoint_K != null ? { meltingPoint_K: input.meltingPoint_K } : {}),
  };
}
