import type { CompoundSelection } from '../../../../materials';

/** One preset solid offered on the fluidized-bed particle list. */
export type HtcParticleMaterial = {
  id: string;
  label: string;
  selection: Extract<CompoundSelection, { source: 'compound' }>;
};
