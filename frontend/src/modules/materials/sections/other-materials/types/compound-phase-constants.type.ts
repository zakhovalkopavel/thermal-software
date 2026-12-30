import type { MaterialPhase } from '../../../types/material-phase.type';
import type { PhaseConstants } from './phase-constants.type';

export type CompoundPhaseConstants = { id: string; common: PhaseConstants } & Record<MaterialPhase, PhaseConstants>;
