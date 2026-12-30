import { useMemo } from 'react';
import { Stack, Typography } from '@mui/material';
import { ResultTable } from '@/shared/ui/calc';
import type { ResultTableColumn } from '@/shared/ui/calc';
import { PhasePropertyChart } from './charts/PhasePropertyChart';
import { PHASE_PROPERTIES } from './constants/phase-properties.constants';
import { PhasePropertyLabel } from './PhasePropertyLabel';
import type { OtherMaterialResultsProps } from './types/other-material-results-props.type';
import type { PhasePropertyRow } from './types/phase-property-row.type';

const TEMPERATURE_COLUMN: ResultTableColumn<PhasePropertyRow> = {
  key: 'T_K',
  label: 'T',
  quantity: 'temperature',
  digits: 5,
};

/** Calculated properties of the selected state; a property without any valid value is not listed. */
export function OtherMaterialResults({ name, phase, rows }: OtherMaterialResultsProps) {
  const properties = useMemo(
    () => PHASE_PROPERTIES[phase].filter(({ key }) => rows.some((row) => row[key] !== undefined)),
    [phase, rows],
  );
  const columns = useMemo<ResultTableColumn<PhasePropertyRow>[]>(
    () => [
      TEMPERATURE_COLUMN,
      ...properties.map(({ key, symbol, subscript, name: propertyName, unit, quantity }) => ({
        key,
        label: <PhasePropertyLabel symbol={symbol} subscript={subscript} name={propertyName} />,
        unit,
        quantity,
      })),
    ],
    [properties],
  );

  if (properties.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No valid values for the {phase} at these temperatures.
      </Typography>
    );
  }
  return (
    <Stack spacing={2}>
      {rows.length > 1 && <PhasePropertyChart name={name} rows={rows} properties={properties} />}
      <Stack spacing={1}>
        <Typography variant="subtitle2">Properties versus T ({phase})</Typography>
        <ResultTable columns={columns} rows={rows} rowKey={(row) => String(row.T_K)} />
      </Stack>
    </Stack>
  );
}
