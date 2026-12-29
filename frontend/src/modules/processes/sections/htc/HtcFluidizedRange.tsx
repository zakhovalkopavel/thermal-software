import { Alert, Grid, Stack } from '@mui/material';
import { ResultCard } from '@/shared/ui/calc';
import { fluidizedVelocityWarning } from './mappers/fluidized-velocity-warning.mapper';
import type { FluidizedBedLimits } from './types/fluidized-bed-limits.type';

/** Read-only minimum fluidization and terminal velocities, with a warning when the flow velocity is outside them. */
export function HtcFluidizedRange({
  velocity_m_s,
  limits,
  error,
}: {
  velocity_m_s: number | null;
  limits: FluidizedBedLimits | undefined;
  error: Error | null;
}) {
  const warning = fluidizedVelocityWarning(velocity_m_s, limits);
  return (
    <Stack spacing={1}>
      <Grid container spacing={1}>
        <Grid size={6}>
          <ResultCard label="Minimum fluidization velocity" value={limits?.U_mf_m_s} unit="m/s" hint="The bed is fixed below it" />
        </Grid>
        <Grid size={6}>
          <ResultCard label="Terminal velocity" value={limits?.U_t_m_s} unit="m/s" hint="Particles leave the bed above it" />
        </Grid>
      </Grid>
      {error && <Alert severity="warning">The velocity range could not be calculated: {error.message}</Alert>}
      {warning && <Alert severity="warning">{warning}</Alert>}
    </Stack>
  );
}
