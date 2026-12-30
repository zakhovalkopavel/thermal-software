import { Box } from '@mui/material';
import { htcRegimeHintRows } from './mappers/htc-regime-hint-rows.mapper';
import { HtcRegimeRangeTable } from './HtcRegimeRangeTable';
import type { HtcUnits } from './types/htc-units.type';
import type { RegimeHint } from './types/regime-hint.type';

export function HtcRegimeHintAlert({
  hint,
  units,
  followForm = true,
  solutionNote,
}: {
  hint: RegimeHint;
  units: HtcUnits;
  followForm?: boolean;
  solutionNote?: string;
}) {
  const rows = htcRegimeHintRows(hint, units.temperature, { followForm, solutionNote });
  return (
    <Box
      sx={{
        width: '100%',
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        overflow: 'hidden',
      }}
    >
      <HtcRegimeRangeTable hint={hint} rows={rows} />
    </Box>
  );
}
