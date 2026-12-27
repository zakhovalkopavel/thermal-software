import type { AnnulusLaminarNuRow } from '../types/annulus-laminar-nu-row.type';

/**
 * Concentric-annulus fully developed laminar Nu, one wall heated.
 * RohsenowHartnettCho1998 Table 5.14, r* = d_i / d_o.
 * Kind 3 is uniform wall temperature; kind 2 is uniform heat flux.
 * Kind-3 dashes are omitted from the T fields. Kind 2 keeps every printed row.
 */
export const ANNULUS_LAMINAR_NU: ReadonlyArray<AnnulusLaminarNuRow> = [
  { rStar: 0.01, innerQ: 54.01669, outerQ: 4.69234 },
  { rStar: 0.02, innerT: 32.337, outerT: 3.9934, innerQ: 32.70512, outerQ: 4.73424 },
  { rStar: 0.04, innerQ: 20.50925, outerQ: 4.77803 },
  { rStar: 0.05, innerT: 17.460, outerT: 4.0565, innerQ: 17.81128, outerQ: 4.79098 },
  { rStar: 0.08, innerQ: 13.46806, outerQ: 4.80270 },
  { rStar: 0.10, innerT: 11.560, outerT: 4.1135, innerQ: 11.90578, outerQ: 4.83421 },
  { rStar: 0.15, innerQ: 9.68703, outerQ: 4.86026 },
  { rStar: 0.25, innerT: 7.3708, outerT: 4.2321, innerQ: 7.75347, outerQ: 4.90475 },
  { rStar: 0.40, innerQ: 6.58330, outerQ: 4.97917 },
  { rStar: 0.50, innerT: 5.7382, outerT: 4.4293, innerQ: 6.18102, outerQ: 5.03653 },
  { rStar: 0.80, innerQ: 5.57849, outerQ: 5.23654 },
  { rStar: 1.00, innerT: 4.8608, outerT: 4.8608, innerQ: 5.38462, outerQ: 5.38462 },
];
