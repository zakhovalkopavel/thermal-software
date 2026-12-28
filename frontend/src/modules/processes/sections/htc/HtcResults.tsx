import { useMemo, useState } from 'react';
import { Alert, Box, Chip, Grid, Stack, Typography } from '@mui/material';
import { ResultCard, ResultTable } from '@/shared/ui/calc';
import type { ResultTableColumn } from '@/shared/ui/calc';
import { HtcVelocityChart } from './charts/HtcVelocityChart';
import { NusseltReynoldsChart } from './charts/NusseltReynoldsChart';
import { HTC_DEFAULTS } from './constants/htc-defaults.constants';
import { HTC_UI } from './constants/htc-ui.constants';
import { HtcVelocitySweepPanel } from './HtcVelocitySweepPanel';
import { useVelocitySweep } from './hooks/useVelocitySweep';
import { toCorrelationRows } from './mappers/correlation-rows.mapper';
import { toCorrelationWarnings } from './mappers/correlation-warnings.mapper';
import { formatHtcTemperature } from './mappers/format-htc-temperature.mapper';
import { toVelocityGrid } from './mappers/velocity-grid.mapper';
import type { CorrelationRow } from './types/correlation-row.type';
import type { DimensionlessInput } from './types/dimensionless-input.type';
import type { HtcResultsProps } from './types/htc-results-props.type';
import type { VelocitySweepDraft } from './types/velocity-sweep-draft.type';

const CORRELATION_COLUMNS: ResultTableColumn<CorrelationRow>[] = [
  { key: 'name', label: 'Correlation', align: 'left', render: (row) => (row.used ? <strong>{row.name} (used)</strong> : row.name) },
  { key: 'Nu', label: 'Nu' },
  { key: 'h_W_m2K', label: 'h', unit: 'W/(m²·K)' },
  {
    key: 'rangeValid',
    label: 'In range',
    align: 'center',
    render: (row) => <Chip size="small" label={row.rangeValid ? 'yes' : 'no'} color={row.rangeValid ? 'success' : 'default'} variant="outlined" />,
  },
  { key: 'warning', label: 'Warning', align: 'left' },
];

export function HtcResults({ input, result, correlations, units }: HtcResultsProps) {
  const [sweep, setSweep] = useState<VelocitySweepDraft>(HTC_DEFAULTS.sweep);
  const [sweepRequest, setSweepRequest] = useState<{ input: DimensionlessInput; velocities: number[] } | null>(null);
  const [sweepError, setSweepError] = useState<string | null>(null);
  const defaultVelocities = useMemo(() => {
    try {
      return toVelocityGrid(HTC_DEFAULTS.sweep);
    } catch {
      return [];
    }
  }, []);
  const activeSweep = sweepRequest?.input === input
    ? sweepRequest
    : { input, velocities: defaultVelocities };
  const sweepResult = useVelocitySweep(activeSweep.input, activeSweep.velocities);
  const plotted = sweepResult.points.some((point) => point.result);

  const selected = correlations.find((item) => item.name === (input.preferredCorrelation ?? result.correlation));
  const warnings = useMemo(() => toCorrelationWarnings(selected, result), [selected, result]);
  const rows = useMemo(() => toCorrelationRows(result), [result]);

  const runSweep = () => {
    try {
      setSweepRequest({ input, velocities: toVelocityGrid(sweep) });
      setSweepError(null);
    } catch (error) {
      setSweepError((error as Error).message);
    }
  };

  return (
    <Stack spacing={2}>
      {result.regimeHint && (
        <Alert severity={result.regimeHint.regime ? 'info' : 'warning'}>
          Probable regime: {result.regimeHint.regime ?? 'undetermined'}
          {result.regimeHint.boilingTemperature_K !== undefined
            ? ` · T_sat ${formatHtcTemperature(result.regimeHint.boilingTemperature_K, units.temperature)}`
            : ''}
          {result.regimeHint.leidenfrostTemperature_K !== undefined
            ? ` · Leidenfrost ${formatHtcTemperature(result.regimeHint.leidenfrostTemperature_K, units.temperature)}`
            : ''}
          {result.regimeHint.missingBoundaries.length > 0
            ? ` · ${result.regimeHint.missingBoundaries.join(' ')}`
            : ''}
          {result.regimeHint.notes.length > 0 ? ` · ${result.regimeHint.notes.join(' ')}` : '.'}
          The form regime follows this prediction until you change it.
        </Alert>
      )}
      {result.radiationSkippedReason && <Alert severity="info">{result.radiationSkippedReason}</Alert>}
      <Grid container spacing={1}>
        <Grid size={{ xs: 6, md: 3 }}>
          <ResultCard label="h" value={result.h_W_m2K} unit="W/(m²·K)" />
        </Grid>
        {result.h_conv_W_m2K !== undefined && (
          <Grid size={{ xs: 6, md: 3 }}>
            <ResultCard
              label="h_conv"
              value={result.h_conv_W_m2K}
              unit="W/(m²·K)"
              hint={result.shareConv !== undefined ? `share ${result.shareConv.toPrecision(3)}` : undefined}
            />
          </Grid>
        )}
        {result.h_rad_W_m2K !== undefined && (
          <Grid size={{ xs: 6, md: 3 }}>
            <ResultCard
              label="h_rad"
              value={result.h_rad_W_m2K}
              unit="W/(m²·K)"
              hint={result.shareRad !== undefined ? `share ${result.shareRad.toPrecision(3)}` : undefined}
            />
          </Grid>
        )}
        {result.meanBeamLength_m !== undefined && (
          <Grid size={{ xs: 6, md: 3 }}>
            <ResultCard label="L" value={result.meanBeamLength_m} unit="m" hint="Mean beam length" />
          </Grid>
        )}
        <Grid size={{ xs: 6, md: 3 }}>
          <ResultCard label="Nu" value={result.Nu} hint={result.correlation} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <ResultCard label="Re" value={result.Re} hint={`Regime: ${result.regime}`} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <ResultCard label="Pr" value={result.Pr} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <ResultCard label="Gr" value={result.Gr} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <ResultCard label="Ra" value={result.Ra} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <ResultCard label="Convection" value={result.isNatural ? 'natural' : 'forced'} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <ResultCard label="Correlation in range" value={result.rangeValid ? 'yes' : 'no'} />
        </Grid>
      </Grid>
      {result.preferredRequested && !result.preferredUsed && (
        <Alert severity="warning">
          {result.preferredRequested} was not used: {result.preferredRejectedReason ?? 'rejected by the backend'}. {result.correlation} was used instead.
        </Alert>
      )}
      {result.warning && <Alert severity="warning">{result.warning}</Alert>}
      {warnings.map((warning) => (
        <Alert key={warning} severity="info">
          {warning}
        </Alert>
      ))}
      {result.correlations && result.correlations.length > 0 && (
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Ranked correlations
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {result.correlations.map((item) => `${item.rank}. ${item.name}${item.auto ? ' (Auto)' : ''}${item.rangeValid ? '' : ' · out of range'}`).join(' · ')}
          </Typography>
        </Box>
      )}
      {rows.length > 0 && (
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Comparison correlations
          </Typography>
          <ResultTable columns={CORRELATION_COLUMNS} rows={rows} rowKey={(row) => row.name} maxHeight={HTC_UI.correlationTableMaxHeight} />
          <Typography variant="caption" color="text.secondary">
            h per correlation is scaled from the used one (same λ and characteristic length).
          </Typography>
        </Box>
      )}
      <Box>
        <Typography variant="subtitle2" gutterBottom>
          Velocity sweep
        </Typography>
        <HtcVelocitySweepPanel
          sweep={sweep}
          loading={sweepResult.loading}
          error={sweepError}
          failed={sweepResult.failed}
          onSweep={setSweep}
          onRun={runSweep}
        />
      </Box>
      {plotted && (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, xl: 6 }}>
            <HtcVelocityChart points={sweepResult.points} correlation={selected} />
          </Grid>
          <Grid size={{ xs: 12, xl: 6 }}>
            <NusseltReynoldsChart points={sweepResult.points} correlation={selected} />
          </Grid>
        </Grid>
      )}
    </Stack>
  );
}
