import type { HtcDraft } from '../types/htc-draft.type';

/** Correlation-family key from the object form, flow velocity, and surface temperature. */
export function htcConvectionGeometryKey(draft: HtcDraft): string {
  const w = draft.values.w_m_s ?? 0;
  const flowing = w > 0;
  const Ts = draft.values.T_surface_K;
  const Tf = draft.values.T_fluid_K;
  const isothermal = Ts !== null && Tf !== null && Ts === Tf;
  if (draft.geometry === 'vertical_plate' || draft.geometry === 'vertical_cylinder') {
    if (!flowing) return draft.geometry;
    if (isothermal) return draft.geometry === 'vertical_plate' ? 'flat_plate' : 'cylinder_crossflow';
    return 'mixed_plate_vertical';
  }
  if (draft.geometry === 'sphere_natural') return flowing ? 'sphere_forced' : 'sphere_natural';
  if (draft.geometry === 'horizontal_cylinder') return flowing ? 'cylinder_crossflow' : 'horizontal_cylinder';
  if (
    draft.geometry === 'horizontal_plate_hot_up'
    || draft.geometry === 'horizontal_plate_hot_down'
    || draft.geometry === 'inclined_plate'
  ) {
    return flowing ? 'flat_plate' : draft.geometry;
  }
  if (draft.geometry === 'pipe_circular') {
    if (!flowing || isothermal) return 'pipe_circular';
    return 'mixed_pipe_vertical';
  }
  return draft.geometry;
}
