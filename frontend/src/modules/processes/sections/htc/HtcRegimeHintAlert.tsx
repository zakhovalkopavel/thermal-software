import { Alert, Stack, Typography } from '@mui/material';
import { formatHtcTemperature } from './mappers/format-htc-temperature.mapper';
import { htcRegimeFluxLines } from './mappers/htc-regime-flux-lines.mapper';
import { htcRegimeRangeRows } from './mappers/htc-regime-range-rows.mapper';
import { HtcRegimeRangeTable } from './HtcRegimeRangeTable';
import { HtcSatSymbol } from './HtcSatSymbol';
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
  const ranges = htcRegimeRangeRows(hint, units.temperature);
  const fluxes = htcRegimeFluxLines(hint);
  return (
    <Alert severity={hint.regime ? 'info' : 'warning'}>
      <Stack spacing={0.5}>
        <Typography variant="body2" component="div">
          Probable regime: {hint.regime ?? 'undetermined'}
          {hint.boilingTemperature_K !== undefined ? (
            <>
              {' · '}
              <HtcSatSymbol /> {formatHtcTemperature(hint.boilingTemperature_K, units.temperature)}
            </>
          ) : null}
          {hint.leidenfrostTemperature_K !== undefined
            ? ` · Leidenfrost ${formatHtcTemperature(hint.leidenfrostTemperature_K, units.temperature)}`
            : ''}
          {hint.missingBoundaries.length > 0 ? ` · ${hint.missingBoundaries.join(' ')}` : ''}
          {hint.notes.length > 0 ? ` · ${hint.notes.join(' ')}` : '.'}
          {followForm ? ' The form regime follows this prediction until you change it.' : ''}
          {solutionNote ? ` ${solutionNote}` : ''}
        </Typography>
        <HtcRegimeRangeTable rows={ranges} />
        {fluxes.map((line) => (
          <Typography key={line} variant="body2">
            {line}
          </Typography>
        ))}
      </Stack>
    </Alert>
  );
}
