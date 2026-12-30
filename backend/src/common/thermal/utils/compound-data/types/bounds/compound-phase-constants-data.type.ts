import { PhaseConstants } from './phase-constants.type';

/** Published scalars split into those of the compound and those valid for one phase only. */
export type CompoundPhaseConstantsData = {
  id: string;
  common: PhaseConstants;
  gas: PhaseConstants;
  liquid: PhaseConstants;
  solid: PhaseConstants;
};
