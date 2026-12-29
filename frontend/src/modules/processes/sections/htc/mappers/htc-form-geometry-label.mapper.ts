import { HTC_GEOMETRY_FORMS } from '../constants/htc-geometry-forms.constants';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';

/** Object-form name for the geometry dropdown. */
export function htcFormGeometryLabel(geometry: FlowGeometryInfo): string {
  return HTC_GEOMETRY_FORMS.labels[geometry.key as keyof typeof HTC_GEOMETRY_FORMS.labels] ?? geometry.description;
}
