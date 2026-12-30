import { useMemo, useState } from 'react';
import { Alert, Box, Chip, Grid, Stack, Typography } from '@mui/material';
import { ResultCard, ResultTable } from '@/shared/ui/calc';
import type { ResultTableColumn } from '@/shared/ui/calc';
import { HtcTemperatureChart } from './charts/HtcTemperatureChart';
import { HtcVelocityChart } from './charts/HtcVelocityChart';
import { NusseltReynoldsChart } from './charts/NusseltReynoldsChart';
import { HTC_DEFAULTS } from './constants/htc-defaults.constants';
import { HTC_UI } from './constants/htc-ui.constants';
import { HtcFluidizedCharts } from './HtcFluidizedCharts';
import { HtcRankedCorrelations } from './HtcRankedCorrelations';
import { HtcRegimeHintAlert } from './HtcRegimeHintAlert';
import { HtcTemperatureSweepPanel } from './HtcTemperatureSweepPanel';
import { HtcVelocitySweepPanel } from './HtcVelocitySweepPanel';
import { useTemperatureSweep } from './hooks/useTemperatureSweep';
import { useVelocitySweep } from './hooks/useVelocitySweep';
import { defaultHtcTemperatureSweep } from './mappers/default-htc-temperature-sweep.mapper';
import { htcUsesTemperatureSweep } from './mappers/htc-boiling-plots.mapper';
import { htcCorrelationTitle } from './mappers/htc-correlation-title.mapper';
import { toCorrelationRows } from './mappers/correlation-rows.mapper';
import { toCorrelationWarnings } from './mappers/correlation-warnings.mapper';
import { toTemperatureGrid } from './mappers/temperature-grid.mapper';
import { toVelocityGrid } from './mappers/velocity-grid.mapper';
import type { CorrelationRow } from './types/correlation-row.type';
import type { DimensionlessInput } from './types/dimensionless-input.type';
import type { HtcResultsProps } from './types/htc-results-props.type';
import type { TemperatureSweepDraft } from './types/temperature-sweep-draft.type';
import type { VelocitySweepDraft } from './types/velocity-sweep-draft.type';

const CORRELATION_COLUMNS: ResultTableColumn<CorrelationRow>[] = [
  { key: 'title', label: 'Correlation', align: 'left', render: (row) => (row.used ? <strong>{row.title} (used)</strong> : row.title) },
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

export function HtcResults({ input, result, correlations, units, liquidWindow = null }: HtcResultsProps) {
  const boilingPlots = htcUsesTemperatureSweep(input.geometry);
  const bed = result.fluidizedBed;
  const velocityPlots = !boilingPlots && !bed;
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
  const defaultTemperatures = useMemo(() => {
    try {
      return toTemperatureGrid(defaultHtcTemperatureSweep(input.T_fluid_K, liquidWindow, units.temperature));
    } catch {
      return [];
    }
  }, [input.T_fluid_K, liquidWindow, units.temperature]);
  const [tempSweep, setTempSweep] = useState<TemperatureSweepDraft>(
    defaultHtcTemperatureSweep(input.T_fluid_K, liquidWindow, units.temperature),
  );
  const [tempRequest, setTempRequest] = useState<{ input: DimensionlessInput; temperatures: number[] } | null>(null);
  const [tempError, setTempError] = useState<string | null>(null);
  const activeSweep = sweepRequest?.input === input
    ? sweepRequest
    : { input, velocities: defaultVelocities };
  const activeTemp = tempRequest?.input === input
    ? tempRequest
    : { input, temperatures: defaultTemperatures };
  const sweepResult = useVelocitySweep(velocityPlots ? activeSweep.input : null, velocityPlots ? activeSweep.velocities : []);
  const tempResult = useTemperatureSweep(
    boilingPlots ? activeTemp.input : null,
    boilingPlots ? activeTemp.temperatures : [],
  );
  const plotted = sweepResult.points.some((point) => point.result);
  const tempPlotted = tempResult.points.some((point) => point.result);

  const selected = correlations.find((item) => item.name === (input.preferredCorrelation ?? result.correlation));
  const warnings = useMemo(() => toCorrelationWarnings(selected, result), [selected, result]);
  const rows = useMemo(() => toCorrelationRows(result, correlations), [result, correlations]);

  const runSweep = () => {
    try {
      setSweepRequest({ input, velocities: toVelocityGrid(sweep) });
      setSweepError(null);
    } catch (error) {
      setSweepError((error as Error).message);
    }
  };

  const runTempSweep = () => {
    try {
      setTempRequest({ input, temperatures: toTemperatureGrid(tempSweep) });
      setTempError(null);
    } catch (error) {
      setTempError((error as Error).message);
    }
  };

  return (
    <Stack spacing={2}>
      {result.regimeHint && <HtcRegimeHintAlert hint={result.regimeHint} units={units} />}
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
          <ResultCard label="Nu" value={result.Nu} hint={htcCorrelationTitle(result.correlation, correlations)} />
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
        {!boilingPlots && (
          <Grid size={{ xs: 6, md: 3 }}>
            <ResultCard label="Convection" value={result.isNatural ? 'natural' : 'forced'} />
          </Grid>
        )}
        <Grid size={{ xs: 6, md: 3 }}>
          <ResultCard label="Correlation in range" value={result.rangeValid ? 'yes' : 'no'} />
        </Grid>
      </Grid>
      {result.preferredRequested && !result.preferredUsed && (
        <Alert severity="warning">
          {htcCorrelationTitle(result.preferredRequested, correlations)} was not used: {result.preferredRejectedReason ?? 'rejected by the backend'}. {htcCorrelationTitle(result.correlation, correlations)} was used instead.
        </Alert>
      )}
      {result.fluidizedBed && (
        <Grid container spacing={1}>
          <Grid size={{ xs: 6, md: 3 }}>
            <ResultCard
              label="Minimum fluidization velocity"
              value={result.fluidizedBed.U_mf_m_s}
              unit="m/s"
            />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <ResultCard label="Terminal velocity" value={result.fluidizedBed.U_t_m_s} unit="m/s" />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <ResultCard label="Bed void fraction" value={result.fluidizedBed.voidage} hint="At the flow velocity" />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <ResultCard label="h, bed to surface" value={result.fluidizedBed.h_wall_W_m2K} unit="W/(m²·K)" />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <ResultCard label="h, fluid to particle" value={result.fluidizedBed.h_particle_W_m2K} unit="W/(m²·K)" />
          </Grid>
        </Grid>
      )}
      {result.warning && <Alert severity="warning">{result.warning}</Alert>}
      {warnings.map((warning) => (
        <Alert key={warning} severity="info">
          {warning}
        </Alert>
      ))}
      {result.correlations && result.correlations.length > 0 && (
        <HtcRankedCorrelations
          ranked={result.correlations}
          correlations={correlations}
          compareAll={input.compareAll}
          compareKeys={input.compareKeys}
          preferredCorrelation={input.preferredCorrelation}
        />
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
      {bed ? (
        <HtcFluidizedCharts key={JSON.stringify(input)} input={input} bed={bed} units={units} />
      ) : boilingPlots ? (
        <>
          <Box>
            <Typography variant="subtitle2" gutterBottom>
              Medium-temperature sweep
            </Typography>
            <HtcTemperatureSweepPanel
              sweep={tempSweep}
              units={units}
              loading={tempResult.loading}
              error={tempError}
              failed={tempResult.failed}
              onSweep={setTempSweep}
              onRun={runTempSweep}
            />
          </Box>
          {tempPlotted && <HtcTemperatureChart points={tempResult.points} temperatureUnit={units.temperature} />}
        </>
      ) : (
        <>
          <Box>
            <Typography variant="subtitle2" gutterBottom>
              {HTC_UI.flowVelocityLabel} sweep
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
        </>
      )}
    </Stack>
  );
}
