import { AqueousCurveFit } from './aqueous-curve-fit.type';

/** One stored liquidus branch: ice, hydrate/`solid`, named salt, or boiling. */
export type AqueousLiquidusBranch = {
  phase: string;
  from?: string | null;
  to?: string | null;
  points?: number[][];
  fits?: AqueousCurveFit[];
};
