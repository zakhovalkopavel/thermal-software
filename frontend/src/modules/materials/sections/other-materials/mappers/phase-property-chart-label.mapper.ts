import type { PhaseProperty } from '../types/phase-property.type';

const SUBSCRIPTS: Record<string, string> = {
  p: 'ₚ',
  v: 'ᵥ',
  r: 'ᵣ',
  sat: 'ₛₐₜ',
  vap: 'ᵥₐₚ',
};

/** Plain-text property label for the chart title and axis, with Unicode subscripts. */
export function toPhasePropertyChartLabel({ symbol, subscript, name }: PhaseProperty): string {
  const mark = subscript ? (SUBSCRIPTS[subscript] ?? subscript) : '';
  return name ? `${symbol}${mark} (${name})` : `${symbol}${mark}`;
}
