/**
 * Ion counts and charges for one fully dissociated strong electrolyte.
 * ν₊ z₊ = ν₋ |z₋|.
 */
export type ElectrolyteStoichiometry = {
  zPlus: number;
  zMinus: number;
  nuPlus: number;
  nuMinus: number;
};
