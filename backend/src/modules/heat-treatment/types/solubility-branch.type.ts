/**
 * One Conde solubility-boundary polynomial.
 * `form` selects the printed ice-line exponent.
 */
export type SolubilityBranch = {
  solid: string;
  order: number;
  ice: boolean;
  form: 'polynomial' | 'licl-ice' | 'cacl2-ice';
  coefficients: number[];
  ref: string;
  page?: number;
};
