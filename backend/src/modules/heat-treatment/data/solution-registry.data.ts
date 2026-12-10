import { SolutionAnionClass } from '../enums/solution-anion-class.enum';
import { SolutionCation } from '../enums/solution-cation.enum';
import { SolutionSoluteId } from '../enums/solution-solute-id.enum';
import { SolutionRegistryEntry } from '../types/solution-registry-entry.type';

/**
 * Aqueous quench-solution registry keyed by conventional formula.
 * Enum members are metal/cation-first (e.g. `SolutionSoluteId.NaNO3`,
 * `SolutionSoluteId.MgN2O4` → `'Mg(NO2)2'`).
 */
export const SOLUTION_REGISTRY: Record<SolutionSoluteId, SolutionRegistryEntry> = {
  [SolutionSoluteId.NaCl]: {
    id: SolutionSoluteId.NaCl,
    anionClass: SolutionAnionClass.Chloride,
    cation: SolutionCation.Na,
  },
  [SolutionSoluteId.KCl]: {
    id: SolutionSoluteId.KCl,
    anionClass: SolutionAnionClass.Chloride,
    cation: SolutionCation.K,
  },
  [SolutionSoluteId.CaCl2]: {
    id: SolutionSoluteId.CaCl2,
    anionClass: SolutionAnionClass.Chloride,
    cation: SolutionCation.Ca,
  },
  [SolutionSoluteId.MgCl2]: {
    id: SolutionSoluteId.MgCl2,
    anionClass: SolutionAnionClass.Chloride,
    cation: SolutionCation.Mg,
  },
  [SolutionSoluteId.NaNO3]: {
    id: SolutionSoluteId.NaNO3,
    anionClass: SolutionAnionClass.Nitrate,
    cation: SolutionCation.Na,
  },
  [SolutionSoluteId.KNO3]: {
    id: SolutionSoluteId.KNO3,
    anionClass: SolutionAnionClass.Nitrate,
    cation: SolutionCation.K,
  },
  [SolutionSoluteId.CaN2O6]: {
    id: SolutionSoluteId.CaN2O6,
    anionClass: SolutionAnionClass.Nitrate,
    cation: SolutionCation.Ca,
  },
  [SolutionSoluteId.MgN2O6]: {
    id: SolutionSoluteId.MgN2O6,
    anionClass: SolutionAnionClass.Nitrate,
    cation: SolutionCation.Mg,
  },
  [SolutionSoluteId.NaNO2]: {
    id: SolutionSoluteId.NaNO2,
    anionClass: SolutionAnionClass.Nitrite,
    cation: SolutionCation.Na,
  },
  [SolutionSoluteId.KNO2]: {
    id: SolutionSoluteId.KNO2,
    anionClass: SolutionAnionClass.Nitrite,
    cation: SolutionCation.K,
  },
  [SolutionSoluteId.CaN2O4]: {
    id: SolutionSoluteId.CaN2O4,
    anionClass: SolutionAnionClass.Nitrite,
    cation: SolutionCation.Ca,
  },
  [SolutionSoluteId.MgN2O4]: {
    id: SolutionSoluteId.MgN2O4,
    anionClass: SolutionAnionClass.Nitrite,
    cation: SolutionCation.Mg,
  },
  [SolutionSoluteId.Na2CO3]: {
    id: SolutionSoluteId.Na2CO3,
    anionClass: SolutionAnionClass.Carbonate,
    cation: SolutionCation.Na,
  },
  [SolutionSoluteId.K2CO3]: {
    id: SolutionSoluteId.K2CO3,
    anionClass: SolutionAnionClass.Carbonate,
    cation: SolutionCation.K,
  },
  [SolutionSoluteId.NaOH]: {
    id: SolutionSoluteId.NaOH,
    anionClass: SolutionAnionClass.Hydroxide,
    cation: SolutionCation.Na,
  },
};
