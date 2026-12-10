import { SOLUTION_REGISTRY } from '../data/solution-registry.data';
import { SolutionAnionClass } from '../enums/solution-anion-class.enum';
import { SolutionCation } from '../enums/solution-cation.enum';
import { SolutionSoluteId } from '../enums/solution-solute-id.enum';
import { SolutionRegistryEntry } from '../types/solution-registry-entry.type';

/**
 * Lookup helpers for {@link SOLUTION_REGISTRY}.
 */
export class SolutionRegistry {
  static all(): SolutionRegistryEntry[] {
    return Object.values(SOLUTION_REGISTRY);
  }

  static ids(): SolutionSoluteId[] {
    return Object.keys(SOLUTION_REGISTRY) as SolutionSoluteId[];
  }

  static has(id: string): id is SolutionSoluteId {
    return Object.prototype.hasOwnProperty.call(SOLUTION_REGISTRY, id);
  }

  static get(id: SolutionSoluteId): SolutionRegistryEntry {
    return SOLUTION_REGISTRY[id];
  }

  static byAnionClass(anionClass: SolutionAnionClass): SolutionRegistryEntry[] {
    return SolutionRegistry.all().filter((e) => e.anionClass === anionClass);
  }

  static byCation(cation: SolutionCation): SolutionRegistryEntry[] {
    return SolutionRegistry.all().filter((e) => e.cation === cation);
  }
}
