import { HTC_RANKED } from '../constants/htc-ranked.constants';
import type { RankedCorrelation } from '../types/ranked-correlation.type';

export function formatHtcRankedCorrelation(item: RankedCorrelation): string {
  return `${item.rank}. ${item.name}${item.auto ? HTC_RANKED.autoMark : ''}${item.rangeValid ? '' : HTC_RANKED.outOfRange}`;
}
