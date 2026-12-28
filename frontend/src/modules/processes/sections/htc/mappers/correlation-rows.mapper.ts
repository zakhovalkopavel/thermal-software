import type { CorrelationInfo } from '../types/correlation-info.type';
import type { CorrelationRow } from '../types/correlation-row.type';
import type { DimensionlessResult } from '../types/dimensionless-result.type';
import { htcCorrelationTitle } from './htc-correlation-title.mapper';

export function toCorrelationRows(
  result: Pick<
    DimensionlessResult,
    'Nu' | 'h_W_m2K' | 'h_conv_W_m2K' | 'correlation' | 'preferredRequested' | 'correlations' | 'allCorrelations'
  >,
  catalogue: readonly CorrelationInfo[] = [],
): CorrelationRow[] {
  const hUsed = result.h_conv_W_m2K ?? result.h_W_m2K;
  const hPerNu = result.Nu > 0 ? hUsed / result.Nu : 0;
  const rankOf = new Map((result.correlations ?? []).map((item) => [item.name, item.rank]));
  return Object.entries(result.allCorrelations ?? {})
    .map(([name, comparison]) => ({
      name,
      title: htcCorrelationTitle(name, catalogue),
      Nu: comparison.Nu,
      h_W_m2K: comparison.Nu * hPerNu,
      rangeValid: comparison.rangeValid,
      warning: comparison.warning,
      used: name === result.correlation,
    }))
    .sort((left, right) => compareRows(left, right, rankOf, result.preferredRequested));
}

function compareRows(
  left: CorrelationRow,
  right: CorrelationRow,
  rankOf: Map<string, number>,
  preferred: string | undefined,
): number {
  const leftHead = left.name === preferred || (!preferred && left.used);
  const rightHead = right.name === preferred || (!preferred && right.used);
  if (leftHead !== rightHead) return leftHead ? -1 : 1;
  const leftRank = rankOf.get(left.name);
  const rightRank = rankOf.get(right.name);
  if (leftRank !== undefined && rightRank !== undefined && leftRank !== rightRank) {
    return leftRank - rightRank;
  }
  if (left.rangeValid !== right.rangeValid) return left.rangeValid ? -1 : 1;
  return left.name.localeCompare(right.name);
}
