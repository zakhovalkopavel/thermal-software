import { AqueousInvariantPoint } from './aqueous-invariant-point.type';
import { AqueousLiquidusBranch } from './aqueous-liquidus-branch.type';

/** Confirmed `systems/<Salt>-H2O.json` record used by the calculator. */
export type AqueousPhaseSystem = {
  system: string;
  components: string[];
  digitization?: { confirmedAt?: string };
  source?: { figure?: string; printedPage?: number; pdfPage?: number };
  liquidusSource?: { figure?: string; printedPage?: number };
  invariantPoints?: AqueousInvariantPoint[];
  liquidus?: AqueousLiquidusBranch[];
};
