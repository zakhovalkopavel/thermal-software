import type { ReactNode } from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip } from '@mui/material';
import { DIMENSIONLESS_UNIT } from '@/shared/constants/dimensionless-unit.constants';
import { formatValue } from '@/shared/ui/calc/formatters/format';
import { useQuantityUnits } from '@/shared/units';
import type { QuantityUnits } from '@/shared/units';
import type { ResultTableColumn } from '@/shared/ui/calc/types/result-table-column.type';

type ResultTableProps<T> = {
  columns: ReadonlyArray<ResultTableColumn<T>>;
  rows: ReadonlyArray<T>;
  /** Scroll viewport height; omit or pass `false` to size to content (default: no scroll). */
  maxHeight?: number | false;
  stickyHeader?: boolean;
  rowKey?: (row: T, index: number) => string;
};

function dimensionlessMark(symbol: string): ReactNode {
  if (symbol !== DIMENSIONLESS_UNIT.SYMBOL && symbol !== DIMENSIONLESS_UNIT.BRACKETED) {
    return symbol;
  }
  return (
    <Tooltip title={DIMENSIONLESS_UNIT.LABEL}>
      <abbr
        title={DIMENSIONLESS_UNIT.LABEL}
        style={{ textDecoration: 'underline dotted', textUnderlineOffset: '0.15em', cursor: 'help' }}
      >
        {symbol}
      </abbr>
    </Tooltip>
  );
}

function cellValue<T>(row: T, column: ResultTableColumn<T>, units: QuantityUnits): ReactNode {
  if (column.render) return column.render(row);
  const value = (row as Record<string, unknown>)[column.key];
  if (typeof value === 'number') {
    const shown = column.quantity ? units[column.quantity].toDisplay(value) : value;
    return formatValue(shown, column.digits ?? 4);
  }
  if (value === null || value === undefined) return '—';
  if (typeof value === 'string') return dimensionlessMark(value);
  return String(value);
}

function unitSuffix(unit: string | undefined): ReactNode {
  if (!unit) return null;
  return (
    <>
      {', '}
      {dimensionlessMark(unit)}
    </>
  );
}

export function ResultTable<T>({
  columns,
  rows,
  maxHeight = false,
  stickyHeader,
  rowKey,
}: ResultTableProps<T>) {
  const units = useQuantityUnits();
  const scrollable = maxHeight !== false;
  const useSticky = stickyHeader ?? scrollable;
  return (
    <TableContainer
      sx={{
        ...(scrollable ? { maxHeight } : {}),
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
      }}
    >
      <Table size="small" stickyHeader={useSticky}>
        <TableHead>
          <TableRow>
            {columns.map((column) => (
              <TableCell key={column.key} align={column.align ?? 'right'} sx={{ fontWeight: 600 }}>
                {column.label}
                {unitSuffix(column.quantity ? units[column.quantity].symbol : column.unit)}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow key={rowKey ? rowKey(row, index) : index} hover>
              {columns.map((column) => (
                <TableCell key={column.key} align={column.align ?? 'right'}>
                  {cellValue(row, column, units)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
