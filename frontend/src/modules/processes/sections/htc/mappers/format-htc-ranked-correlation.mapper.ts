import { HTC_RANKED } from '../constants/htc-ranked.constants';
import type { RankedCorrelation } from '../types/ranked-correlation.type';

export function formatHtcRankedCorrelation(item: RankedCorrelation, title = item.name): string {
  return `${item.rank}. ${title}${item.auto ? HTC_RANKED.autoMark : ''}${item.rangeValid ? '' : HTC_RANKED.outOfRange}`;
}
