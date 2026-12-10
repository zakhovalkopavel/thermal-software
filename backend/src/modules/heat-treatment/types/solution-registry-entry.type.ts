import { SolutionAnionClass } from '../enums/solution-anion-class.enum';
import { SolutionCation } from '../enums/solution-cation.enum';
import { SolutionSoluteId } from '../enums/solution-solute-id.enum';

/**
 * One aqueous solute in the quench solution registry.
 * `id` is the conventional formula (`SolutionSoluteId` value);
 * enum members are metal/cation-first (e.g. `NaNO3`, `MgN2O4`).
 */
export type SolutionRegistryEntry = {
  id: SolutionSoluteId;
  anionClass: SolutionAnionClass;
  cation: SolutionCation;
};
