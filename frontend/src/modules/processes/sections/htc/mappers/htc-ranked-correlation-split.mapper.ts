import type { HtcRankedCorrelationSplit } from '../types/htc-ranked-correlation-split.type';
import type { RankedCorrelation } from '../types/ranked-correlation.type';

/** Keep Auto or the preferred key, plus keys selected to compare; collapse the rest. */
export function splitHtcRankedCorrelations(
  ranked: readonly RankedCorrelation[],
  options: {
    compareAll?: boolean;
    compareKeys?: readonly string[];
    preferredCorrelation?: string;
  },
): HtcRankedCorrelationSplit {
  if (ranked.length === 0) return { visible: [], collapsed: [] };
  if (options.compareAll) return { visible: [...ranked], collapsed: [] };
  const pinned = new Set<string>([ranked[0].name]);
  if (options.preferredCorrelation) pinned.add(options.preferredCorrelation);
  for (const key of options.compareKeys ?? []) pinned.add(key);
  return {
    visible: ranked.filter((item) => pinned.has(item.name)),
    collapsed: ranked.filter((item) => !pinned.has(item.name)),
  };
}
