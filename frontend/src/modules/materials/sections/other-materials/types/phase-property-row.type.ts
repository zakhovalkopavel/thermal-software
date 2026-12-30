import type { PhasePropertyKey } from './phase-property-key.type';

/** Properties of one state at one temperature; absent when not published or not valid there. */
export type PhasePropertyRow = { T_K: number } & Partial<Record<PhasePropertyKey, number>>;
