import { ResultTable } from '@/shared/ui/calc';
import type { ResultTableColumn } from '@/shared/ui/calc';
import { HTC_REGIME_RANGE } from './constants/htc-regime-range.constants';
import type { HtcRegimeRangeRow } from './types/htc-regime-range-row.type';

const COLUMNS: ResultTableColumn<HtcRegimeRangeRow>[] = [
  { key: 'regime', label: HTC_REGIME_RANGE.regimeColumn, align: 'left' },
  { key: 'window', label: HTC_REGIME_RANGE.windowColumn, align: 'left' },
];

export function HtcRegimeRangeTable({ rows }: { rows: HtcRegimeRangeRow[] }) {
  if (rows.length === 0) return null;
  return <ResultTable columns={COLUMNS} rows={rows} rowKey={(row) => row.regime} />;
}
