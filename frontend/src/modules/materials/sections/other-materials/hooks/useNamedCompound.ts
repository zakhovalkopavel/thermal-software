import { useMemo } from 'react';
import { useCompoundSearch } from '../../../hooks/useCompoundSearch';
import type { CompoundSelection } from '../../../types/compound-selection.type';

type CatalogueSelection = Extract<CompoundSelection, { source: 'compound' }>;

/** The selected compound; a page link carries only the id, so the rest comes from the catalogue. */
export function useNamedCompound(selection: CompoundSelection | null): CatalogueSelection | null {
  const compound = selection?.source === 'compound' ? selection : null;
  const catalogue = useCompoundSearch(compound?.id ?? '', false, Boolean(compound && !compound.formula));
  const hit = catalogue.data?.[0];
  return useMemo(() => {
    if (!compound || compound.formula || !hit || (hit.compoundId ?? hit.id) !== compound.id) return compound;
    return {
      source: 'compound',
      id: compound.id,
      label: hit.name,
      formula: hit.formula,
      displayFormula: hit.displayFormula,
      cas: hit.cas,
      className: hit.class,
      group: hit.group,
    };
  }, [compound, hit]);
}
