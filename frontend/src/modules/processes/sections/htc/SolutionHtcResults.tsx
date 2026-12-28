import { useQuery } from '@tanstack/react-query';
import { Alert, Stack, Typography } from '@mui/material';
import { ResultTable } from '@/shared/ui/calc';
import type { ResultTableColumn } from '@/shared/ui/calc';
import { htcApi } from './api/htc.api';
import { SolutionHtcChart } from './charts/SolutionHtcChart';
import { HTC_UI } from './constants/htc-ui.constants';
import { HtcRegimeHintAlert } from './HtcRegimeHintAlert';
import type { HtcUnits } from './types/htc-units.type';
import type { SolutionHtcPoint } from './types/solution-htc-point.type';
import type { SolutionHtcRequest } from './types/solution-htc-request.type';
import type { SolutionHtcResult } from './types/solution-htc-result.type';

type Row = { quantity: string; primary: string; comparison: string };

export function SolutionHtcResults({
  request,
  result,
  units,
}: {
  request: SolutionHtcRequest;
  result: SolutionHtcResult;
  units: HtcUnits;
}) {
  const temperatureSweep = useQuery({
    queryKey: ['processes', 'htc', 'solution-sweep-t', request],
    queryFn: () =>
      htcApi.solutionHtcSweep({
        ...request,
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
        ...request,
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
    ['Nucleate α', result.primary.nucleate?.alpha_W_m2K ?? null, result.comparison?.nucleate?.alpha_W_m2K ?? null],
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
        {result.primary.correlation ?? 'No correlation'} · properties at the bath temperature
      </Typography>
      <ResultTable columns={columns} rows={rows} />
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
