import { SolubilityBranch } from '../types/solubility-branch.type';
import { SolutionPropertyCorrelation } from '../types/solution-property-correlation.type';
import { ValueBasis } from '../types/value-basis.type';

/**
 * Maps a Conde `solubilityBoundary` correlation onto a solubility branch.
 */
export class CondeSolubilityBranch {
  static fromCorrelation(row: SolutionPropertyCorrelation): SolubilityBranch | undefined {
    const aux = row.auxiliaries;
    const coefficients = row.coefficients.A;
    if (!aux || !Array.isArray(coefficients)) return undefined;
    const form = aux.form;
    const solid = aux.solid;
    const order = aux.order;
    if (
      (form !== 'polynomial' && form !== 'licl-ice' && form !== 'cacl2-ice')
      || typeof solid !== 'string'
      || typeof order !== 'number'
    ) {
      return undefined;
    }
    const basis = CondeSolubilityBranch.literature(row.basis);
    return {
      solid,
      order,
      ice: aux.ice === true,
      form,
      coefficients,
      ref: basis.ref ?? '',
      page: basis.page,
    };
  }

  private static literature(basis: ValueBasis): { ref?: string; page?: number } {
    if ('ref' in basis) return { ref: basis.ref, page: basis.page };
    return {};
  }
}
