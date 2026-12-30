import type { PhaseProperty } from './phase-property.type';
import type { PhasePropertyRow } from './phase-property-row.type';

export type PhasePropertyChartProps = {
  name: string;
  rows: PhasePropertyRow[];
  /** Properties with at least one value; not empty. */
  properties: PhaseProperty[];
};
