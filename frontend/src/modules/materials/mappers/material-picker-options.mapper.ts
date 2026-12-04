import { MATERIAL_PICKER_GROUP_LABELS } from '../constants/material-picker-group-labels.constants';
import type { MaterialGroup } from '../types/material-group.type';
import type { MaterialPickerOption } from '../types/material-picker-option.type';
import type { MaterialPickerSource } from '../types/material-picker-source.type';
import { toRefractoryGroups } from './refractory-groups.mapper';

const METAL_GROUP_ORDER = ['steel', 'superalloy', 'stellite'] as const;

function metalGroupRank(group: string | undefined): number {
  const index = METAL_GROUP_ORDER.indexOf((group ?? '') as (typeof METAL_GROUP_ORDER)[number]);
  return index === -1 ? METAL_GROUP_ORDER.length : index;
}

export function toMaterialPickerOptions(source: MaterialPickerSource, categories?: MaterialGroup[]): MaterialPickerOption[] {
  switch (source.kind) {
    case 'metal':
      return [...source.data]
        .sort(
          (a, b) =>
            metalGroupRank(a.group) - metalGroupRank(b.group)
            || a.name.localeCompare(b.name)
            || a.materialId.localeCompare(b.materialId),
        )
        .map((metal) => {
          const hasThermalConductivity =
            Boolean(metal.lambdaRange_K)
            || (metal.availableProperties?.includes('thermalConductivity') ?? false);
          const canComputeDiffusivity =
            metal.canComputeDiffusivity
            ?? (
              (metal.availableProperties?.includes('thermalConductivity') ?? false)
              && (metal.availableProperties?.includes('specificHeat') ?? false)
              && (metal.availableProperties?.includes('density') ?? false)
            );
          return {
            kind: 'metal' as const,
            id: metal.materialId,
            label: metal.name,
            groupLabel: metal.group
              ? `${MATERIAL_PICKER_GROUP_LABELS.steelsAlloys} · ${metal.group}`
              : MATERIAL_PICKER_GROUP_LABELS.steelsAlloys,
            description: metal.description,
            hasThermalConductivity,
            canComputeDiffusivity,
            lambdaRange_K: metal.lambdaRange_K,
          };
        });
    case 'pure-metal':
      return source.data
        .filter((row) => row.elemental)
        .map((row) => ({
          kind: 'pure-metal' as const,
          id: row.compoundId,
          label: row.formula && row.formula !== row.name ? `${row.name} (${row.formula})` : row.name,
          groupLabel: MATERIAL_PICKER_GROUP_LABELS.pureMetal,
          description: row.formula,
          hasThermalConductivity: true,
          canComputeDiffusivity: row.canComputeDiffusivity,
          lambdaRange_K: row.lambdaRange_K,
        }));
    case 'other-solid':
      return source.data
        .filter((row) => !row.elemental)
        .map((row) => ({
          kind: 'other-solid' as const,
          id: row.compoundId,
          label: row.formula && row.formula !== row.name ? `${row.name} (${row.formula})` : row.name,
          groupLabel: MATERIAL_PICKER_GROUP_LABELS.otherSolid,
          description: row.formula,
          hasThermalConductivity: true,
          canComputeDiffusivity: row.canComputeDiffusivity,
          lambdaRange_K: row.lambdaRange_K,
        }));
    case 'refractory':
      return toRefractoryGroups(source.data).flatMap((group) =>
        group.products.map((product) => ({
          kind: 'refractory' as const,
          id: product.materialId,
          label: product.name,
          groupLabel:
            group.key === 'insulation'
              ? MATERIAL_PICKER_GROUP_LABELS.insulation
              : `${MATERIAL_PICKER_GROUP_LABELS.refractory} · ${group.label}`,
          description: product.description,
          hasThermalConductivity: true,
          canComputeDiffusivity: false,
        })),
      );
    case 'gas':
      return source.data.map((gas) => ({
        kind: 'gas',
        id: gas.key,
        label: gas.formula && gas.formula !== gas.name ? `${gas.name} (${gas.formula})` : gas.name,
        groupLabel: MATERIAL_PICKER_GROUP_LABELS.gas,
      }));
    case 'library':
    case 'mix-component':
      return source.data
        .filter((category) => !categories || categories.includes(category.group))
        .flatMap((category) =>
          category.materials.map((material) => ({
            kind: source.kind,
            id: material.materialId,
            label: material.name,
            groupLabel: category.label,
            description: material.description,
          })),
        );
  }
}
