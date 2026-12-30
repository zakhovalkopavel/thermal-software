import { useMemo } from 'react';
import { Stack, Typography } from '@mui/material';
import { ResultTable } from '@/shared/ui/calc';
import type { ResultTableColumn } from '@/shared/ui/calc';
import { useQuantityUnits } from '@/shared/units';
import { toPhaseConstantRows } from './mappers/phase-constant-rows.mapper';
import { PhaseConstantLabel } from './PhaseConstantLabel';
import type { CompoundPhaseConstants } from './types/compound-phase-constants.type';
import type { PhaseConstantRow } from './types/phase-constant-row.type';

const COLUMNS: ResultTableColumn<PhaseConstantRow>[] = [
  { key: 'name', label: 'Constant', align: 'left', render: (row) => <PhaseConstantLabel {...row} /> },
  { key: 'value', label: 'Value', digits: 5 },
  { key: 'unit', label: 'Unit', align: 'left' },
];

/** T-independent values of the compound and of all its states; the same for every selected state. */
export function OtherMaterialConstants({ constants }: { constants: CompoundPhaseConstants }) {
  const units = useQuantityUnits();
  const rows = useMemo(() => toPhaseConstantRows(constants, units), [constants, units]);
  if (rows.length === 0) return null;
  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">Compound constants</Typography>
      <ResultTable columns={COLUMNS} rows={rows} rowKey={(row) => row.id} />
    </Stack>
  );
}
