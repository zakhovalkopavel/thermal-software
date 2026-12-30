import type { NumberFieldSpec } from '../../../types/number-field-spec.type';
import { GEOMETRY_DIMENSIONS } from '../constants/geometry-dimensions.constants';
import { GEOMETRY_FORM_DIMENSIONS } from '../constants/geometry-form-dimensions.constants';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';

export function toDimensionFieldSpecs(geometry: FlowGeometryInfo): NumberFieldSpec<string>[] {
  const spec = (key: string, required: boolean): NumberFieldSpec<string> => {
    const form = GEOMETRY_FORM_DIMENSIONS[geometry.key]?.[key];
    const known = form ?? GEOMETRY_DIMENSIONS[key] ?? { label: key };
    const helperText = form
      ? (required ? undefined : 'Optional')
      : (required ? known.helperText : ['Optional', known.helperText].filter(Boolean).join(' — '));
    return {
      key,
      label: known.label,
      unit: known.unit ?? GEOMETRY_DIMENSIONS[key]?.unit,
      min: known.min ?? GEOMETRY_DIMENSIONS[key]?.min,
      max: known.max ?? GEOMETRY_DIMENSIONS[key]?.max,
      helperText,
      required,
    };
  };
  return [...geometry.requiredDims.map((key) => spec(key, true)), ...(geometry.optionalDims ?? []).map((key) => spec(key, false))];
}
