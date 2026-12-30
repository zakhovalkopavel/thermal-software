import { useMemo, useState } from 'react';
import { Alert, Box, Stack, Typography } from '@mui/material';
import { useCompoundLiquidBounds } from '../../../materials/hooks/useCompoundLiquidBounds';
import { useCompoundSolidBounds } from '../../../materials/hooks/useCompoundSolidBounds';
import { HtcFluidizedVelocityChart } from './charts/HtcFluidizedVelocityChart';
import { HtcTemperatureChart } from './charts/HtcTemperatureChart';
import { HTC_UI } from './constants/htc-ui.constants';
import { HtcTemperatureSweepPanel } from './HtcTemperatureSweepPanel';
import { HtcVelocitySweepPanel } from './HtcVelocitySweepPanel';
import { useTemperatureSweep } from './hooks/useTemperatureSweep';
import { useVelocitySweep } from './hooks/useVelocitySweep';
import { fluidizedSweepGaps } from './mappers/fluidized-sweep-gaps.mapper';
import { fluidizedTemperatureSweep } from './mappers/fluidized-temperature-sweep.mapper';
import { fluidizedVelocitySweep } from './mappers/fluidized-velocity-sweep.mapper';
import { toTemperatureGrid } from './mappers/temperature-grid.mapper';
import { toVelocityGrid } from './mappers/velocity-grid.mapper';
import type { DimensionlessInput } from './types/dimensionless-input.type';
import type { FluidizedBedResult } from './types/fluidized-bed-result.type';
import type { HtcUnits } from './types/htc-units.type';
import type { TemperatureSweepDraft } from './types/temperature-sweep-draft.type';
import type { VelocitySweepDraft } from './types/velocity-sweep-draft.type';

/** h and void fraction of a fluidized bed against flow velocity, and h against bath temperature. Mount once per result. */
export function HtcFluidizedCharts({
  input,
  bed,
  units,
}: {
  input: DimensionlessInput;
  bed: FluidizedBedResult;
  units: HtcUnits;
}) {
  const liquidId = input.phase === 'liquid' ? (input.compoundId ?? null) : null;
  const solid = useCompoundSolidBounds(input.fluidizedBed?.particleCompoundId ?? null);
  const liquid = useCompoundLiquidBounds(liquidId, input.P_Pa ?? HTC_UI.defaultPressurePa);
  const windowsReady = !solid.isLoading && !liquid.isLoading;

  const defaultVelocity = useMemo(() => fluidizedVelocitySweep(bed), [bed]);
  const defaultTemperature = useMemo(
    () => fluidizedTemperatureSweep(input.T_fluid_K ?? HTC_UI.solutionBath_K, [solid.data, liquid.data], units.temperature),
    [input.T_fluid_K, solid.data, liquid.data, units.temperature],
  );
  const [velocityEdit, setVelocityEdit] = useState<VelocitySweepDraft | null>(null);
  const [velocityRun, setVelocityRun] = useState<number[] | null>(null);
  const [velocityError, setVelocityError] = useState<string | null>(null);
  const [temperatureEdit, setTemperatureEdit] = useState<TemperatureSweepDraft | null>(null);
  const [temperatureRun, setTemperatureRun] = useState<number[] | null>(null);
  const [temperatureError, setTemperatureError] = useState<string | null>(null);
  const velocitySweep = velocityEdit ?? defaultVelocity;
  const temperatureSweep = temperatureEdit ?? defaultTemperature;

  const defaultVelocities = useMemo(() => gridOrEmpty(() => toVelocityGrid(defaultVelocity, true)), [defaultVelocity]);
  const defaultTemperatures = useMemo(() => gridOrEmpty(() => toTemperatureGrid(defaultTemperature)), [defaultTemperature]);
  const velocity = useVelocitySweep(input, velocityRun ?? defaultVelocities);
  const temperature = useTemperatureSweep(windowsReady ? input : null, temperatureRun ?? defaultTemperatures);
  const gaps = fluidizedSweepGaps(temperature.points);

  const runVelocity = () => {
    try {
      setVelocityRun(toVelocityGrid(velocitySweep, true));
      setVelocityError(null);
    } catch (error) {
      setVelocityError((error as Error).message);
    }
  };
  const runTemperature = () => {
    try {
      setTemperatureRun(toTemperatureGrid(temperatureSweep));
      setTemperatureError(null);
    } catch (error) {
      setTemperatureError((error as Error).message);
    }
  };

  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="subtitle2" gutterBottom>
          {HTC_UI.flowVelocityLabel} sweep
        </Typography>
        <HtcVelocitySweepPanel
          sweep={velocitySweep}
          range={defaultVelocity}
          loading={velocity.loading}
          error={velocityError}
          failed={velocity.failed}
          onSweep={setVelocityEdit}
          onRun={runVelocity}
        />
      </Box>
      {velocity.points.some((point) => point.result) && (
        <HtcFluidizedVelocityChart points={velocity.points} />
      )}
      <Box>
        <Typography variant="subtitle2" gutterBottom>
          {HTC_UI.bathTemperatureLabel} sweep
        </Typography>
        <HtcTemperatureSweepPanel
          sweep={temperatureSweep}
          units={units}
          loading={temperature.loading}
          error={temperatureError}
          failed={gaps.failed}
          onSweep={setTemperatureEdit}
          onRun={runTemperature}
        />
      </Box>
      {gaps.notFluidized > 0 && (
        <Alert severity="info">
          {gaps.notFluidized} temperature(s) are not plotted: the bed is not fluidized there at {input.w_m_s} m/s.
        </Alert>
      )}
      {temperature.points.some((point) => point.result) && (
        <HtcTemperatureChart
          points={temperature.points}
          temperatureUnit={units.temperature}
          label={HTC_UI.bathTemperatureLabel}
        />
      )}
    </Stack>
  );
}

function gridOrEmpty(grid: () => number[]): number[] {
  try {
    return grid();
  } catch {
    return [];
  }
}
