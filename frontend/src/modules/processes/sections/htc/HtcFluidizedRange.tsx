import { Alert, Grid, Stack, Typography } from '@mui/material';
import { formatValue, ResultCard } from '@/shared/ui/calc';
import { HTC_UI } from './constants/htc-ui.constants';
import { HtcVelocitySlider } from './HtcVelocitySlider';
import { fluidizedVelocitySweep } from './mappers/fluidized-velocity-sweep.mapper';
import { fluidizedVelocity } from './mappers/fluidized-velocity.mapper';
import type { FluidizedBedLimits } from './types/fluidized-bed-limits.type';

/** Flow-velocity slider over the fluidized range, with the minimum fluidization and terminal velocities. */
export function HtcFluidizedRange({
  velocity_m_s,
  limits,
  error,
  onVelocity,
}: {
  velocity_m_s: number | null;
  limits: FluidizedBedLimits | undefined;
  error: Error | null;
  onVelocity: (velocity_m_s: number) => void;
}) {
  return (
    <Stack spacing={1}>
      <HtcVelocitySlider
        label={HTC_UI.flowVelocityLabel}
        values_m_s={[fluidizedVelocity(velocity_m_s, limits) ?? 0]}
        range={limits && fluidizedVelocitySweep(limits)}
        onChange={([next]) => onVelocity(next)}
      />
      {limits?.U_hmax_m_s !== undefined && (
        <Typography variant="caption" color="text.secondary">
          Highest heat-transfer coefficient at {formatValue(fluidizedVelocity(null, limits))} m/s
        </Typography>
      )}
      <Grid container spacing={1}>
        <Grid size={6}>
          <ResultCard label="Minimum fluidization velocity" value={limits?.U_mf_m_s} unit="m/s" hint="The bed is fixed below it" />
        </Grid>
        <Grid size={6}>
          <ResultCard label="Terminal velocity" value={limits?.U_t_m_s} unit="m/s" hint="Particles leave the bed above it" />
        </Grid>
      </Grid>
      {error && <Alert severity="warning">The velocity range could not be calculated: {error.message}</Alert>}
    </Stack>
  );
}
