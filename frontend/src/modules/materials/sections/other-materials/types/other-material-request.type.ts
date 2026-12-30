import type { MaterialPhase } from '../../../types/material-phase.type';

export type OtherMaterialRequest = {
  compoundId: string;
  phase: MaterialPhase;
  temperatures_K: number[];
  P_Pa: number;
};
