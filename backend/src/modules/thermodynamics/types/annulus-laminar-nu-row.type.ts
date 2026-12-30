/** One printed Table 5.14 row. Kind-3 dashes omit the uniform-T fields. */
export type AnnulusLaminarNuRow = {
  rStar: number;
  innerT?: number;
  outerT?: number;
  innerQ: number;
  outerQ: number;
};
