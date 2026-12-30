import { useQuery } from '@tanstack/react-query';
import { Alert, Box, Chip, Stack, Typography } from '@mui/material';
import { ResultTable } from '@/shared/ui/calc';
import type { ResultTableColumn } from '@/shared/ui/calc';
import { htcApi } from './api/htc.api';
import { SolutionHtcChart } from './charts/SolutionHtcChart';
import { HTC_UI } from './constants/htc-ui.constants';
import { HtcRankedCorrelations } from './HtcRankedCorrelations';
import { HtcRegimeHintAlert } from './HtcRegimeHintAlert';
import { htcCorrelationTitle } from './mappers/htc-correlation-title.mapper';
import { toCorrelationRows } from './mappers/correlation-rows.mapper';
import type { CorrelationInfo } from './types/correlation-info.type';
import type { CorrelationRow } from './types/correlation-row.type';
import type { HtcUnits } from './types/htc-units.type';
import type { SolutionHtcPoint } from './types/solution-htc-point.type';
import type { SolutionHtcRequest } from './types/solution-htc-request.type';
import type { SolutionHtcResult } from './types/solution-htc-result.type';

type Row = { quantity: string; primary: string; comparison: string };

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

export function SolutionHtcResults({
  request,
  result,
  units,
  correlations,
}: {
  request: SolutionHtcRequest;
  result: SolutionHtcResult;
  units: HtcUnits;
  correlations: CorrelationInfo[];
}) {
  const temperatureSweep = useQuery({
    queryKey: ['processes', 'htc', 'solution-sweep-t', request],
    queryFn: () =>
      htcApi.solutionHtcSweep({
        ...sweepRequest(request),
        axis: 'temperature',
        from: Math.max(HTC_UI.solutionSweepMinT_K, request.temperatureK - HTC_UI.solutionSweepDeltaT_K),
        to: Math.max(
          Math.max(HTC_UI.solutionSweepMinT_K, request.temperatureK - HTC_UI.solutionSweepDeltaT_K)
            + HTC_UI.solutionSweepSurfaceGap_K,
          Math.min(
            request.temperatureK + HTC_UI.solutionSweepDeltaT_K,
            request.T_surface_K - HTC_UI.solutionSweepSurfaceGap_K,
          ),
        ),
        pointCount: HTC_UI.solutionSweepPoints,
      }),
  });
  const concentrationSweep = useQuery({
    queryKey: ['processes', 'htc', 'solution-sweep-w', request],
    queryFn: () =>
      htcApi.solutionHtcSweep({
        ...sweepRequest(request),
        axis: 'massFraction',
        temperatureK: request.temperatureK,
        from: HTC_UI.solutionSweepMassFrom,
        to: Math.min(
          HTC_UI.solutionSweepMassToMax,
          request.massFraction + HTC_UI.solutionSweepMassPad,
        ),
        pointCount: HTC_UI.solutionSweepPoints,
      }),
  });
  const rows: Row[] = [
    ['h', result.primary.h_W_m2K, result.comparison?.h_W_m2K],
    ['Nu', result.primary.Nu, result.comparison?.Nu],
    ['Pr', result.primary.Pr, result.comparison?.Pr],
    ['Gr', result.primary.Gr, result.comparison?.Gr],
    ['Ra', result.primary.Ra, result.comparison?.Ra],
    ['β', result.primary.beta_1_K, result.comparison?.beta_1_K],
  ].map(([quantity, primary, comparison]) => ({
    quantity: String(quantity),
    primary: format(primary as number | null, result.primary),
    comparison: result.comparison ? format(comparison as number | null, result.comparison) : '—',
  }));
  const columns: ResultTableColumn<Row>[] = [
    { key: 'quantity', label: 'Quantity' },
    { key: 'primary', label: 'Solution' },
    { key: 'comparison', label: 'Comparison' },
  ];
  const correlationRows =
    result.primary.Nu !== null && result.primary.h_W_m2K !== null && result.primary.correlation
      ? toCorrelationRows(
          {
            Nu: result.primary.Nu,
            h_W_m2K: result.primary.h_W_m2K,
            correlation: result.primary.correlation,
            preferredRequested: request.preferredCorrelation,
            correlations: result.correlations,
            allCorrelations: result.allCorrelations,
          },
          correlations,
        )
      : [];

  return (
    <Stack spacing={2}>
      {result.regimeHint && (
        <HtcRegimeHintAlert
          hint={result.regimeHint}
          units={units}
          solutionNote="Solution HTC offers convection and nucleate only."
        />
      )}
      {result.primary.flag === 'refused' && (
        <Alert severity="warning">{result.primary.message ?? 'Solution HTC refused'}</Alert>
      )}
      {result.primary.nucleate?.message && (
        <Alert severity="info">{result.primary.nucleate.message}</Alert>
      )}
      <Typography variant="body2">
        {result.primary.correlation
          ? htcCorrelationTitle(result.primary.correlation, correlations)
          : 'No correlation'}{' '}
        · properties at {request.regime === 'nucleate' ? 'saturation' : 'the bath temperature'}
      </Typography>
      <ResultTable columns={columns} rows={rows} />
      {result.correlations && result.correlations.length > 0 && (
        <HtcRankedCorrelations
          ranked={result.correlations}
          correlations={correlations}
          compareAll={request.compareAll}
          compareKeys={request.compareKeys}
          preferredCorrelation={request.preferredCorrelation}
        />
      )}
      {correlationRows.length > 0 && (
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Comparison correlations
          </Typography>
          <ResultTable
            columns={CORRELATION_COLUMNS}
            rows={correlationRows}
            rowKey={(row) => row.name}
            maxHeight={HTC_UI.correlationTableMaxHeight}
          />
        </Box>
      )}
      {temperatureSweep.error && (
        <Alert severity="error">{temperatureSweep.error.message}</Alert>
      )}
      {concentrationSweep.error && (
        <Alert severity="error">{concentrationSweep.error.message}</Alert>
      )}
      {temperatureSweep.data && (
        <SolutionHtcChart sweep={temperatureSweep.data} axis="temperature" temperatureUnit={units.temperature} />
      )}
      {concentrationSweep.data && (
        <SolutionHtcChart sweep={concentrationSweep.data} axis="massFraction" temperatureUnit={units.temperature} />
      )}
    </Stack>
  );
}

function format(value: number | null, point: SolutionHtcPoint): string {
  if (point.flag === 'refused') return point.message ?? 'refused';
  return value === null ? '—' : value.toPrecision(5);
}

function sweepRequest(request: SolutionHtcRequest): SolutionHtcRequest {
  const rest = { ...request };
  delete rest.compareAll;
  delete rest.compareKeys;
  delete rest.preferredCorrelation;
  return rest;
}
