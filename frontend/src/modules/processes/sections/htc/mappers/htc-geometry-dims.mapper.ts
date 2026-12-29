import { HTC_UI } from '../constants/htc-ui.constants';

/** Default dimensions when the HTC geometry changes. */
export function defaultHtcGeometryDims(
  key: string,
  previous: Record<string, number | null>,
): Record<string, number | null> {
  if (key === 'film_boiling_vertical_plate') return { b: previous.b ?? 0.1 };
  if (key === 'film_boiling_horizontal_plate') {
    return { a: previous.a ?? 0.1, b: previous.b ?? 0.1 };
  }
  if (key.startsWith('film_boiling_')) return { a: previous.a ?? 0.01 };
  if (key === 'condensation_horizontal_tube_bundle') {
    return { a: previous.a ?? 0.01, N_L: previous.N_L ?? 4 };
  }
  if (key === 'condensation_finned_tube') {
    return { a: previous.a ?? 0.01, e: 0.002, p: 0.004, c: 0.0004 };
  }
  if (
    key === 'condensation_sphere'
    || key === 'condensation_in_tube'
    || key === 'condensation_horizontal_tube'
    || key === 'flow_boiling_in_tube'
  ) {
    return { a: previous.a ?? 0.01 };
  }
  if (key === 'condensation_vertical_plate') return { b: previous.b ?? 0.5 };
  if (key === 'fluidized_bed') return { a: previous.a ?? HTC_UI.fluidizedParticleDiameter_m };
  if (key === 'inclined_cavity') {
    return { a: previous.a ?? 0.02, b: previous.b ?? 0.2, angle_deg: previous.angle_deg ?? 45 };
  }
  return previous;
}
