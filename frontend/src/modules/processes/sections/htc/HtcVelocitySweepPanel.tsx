import { Alert, Button, LinearProgress, Stack } from '@mui/material';
import { NumberField } from '@/shared/ui/calc';
import { HTC_UI } from './constants/htc-ui.constants';
import type { VelocitySweepDraft } from './types/velocity-sweep-draft.type';

export function HtcVelocitySweepPanel({
  sweep,
  loading,
  error,
  failed,
  onSweep,
  onRun,
}: {
  sweep: VelocitySweepDraft;
  loading: boolean;
  error: string | null;
  failed: number;
  onSweep: (next: VelocitySweepDraft) => void;
  onRun: () => void;
}) {
  const setSweepValue = (key: keyof VelocitySweepDraft) => (value: number | null) =>
    onSweep({ ...sweep, [key]: value });

  return (
    <Stack spacing={1}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
        <NumberField label="From" unit="m/s" value={sweep.from_m_s} onChange={setSweepValue('from_m_s')} min={0} />
        <NumberField label="To" unit="m/s" value={sweep.to_m_s} onChange={setSweepValue('to_m_s')} min={0} />
        <NumberField
          label="Points"
          value={sweep.points}
          onChange={setSweepValue('points')}
          min={HTC_UI.sweep.minPoints}
          max={HTC_UI.sweep.maxPoints}
          step={1}
        />
        <Button variant="outlined" onClick={onRun} disabled={loading} sx={{ flexShrink: 0 }}>
          Run sweep
        </Button>
      </Stack>
      {loading && <LinearProgress />}
      {error && <Alert severity="warning">{error}</Alert>}
      {failed > 0 && <Alert severity="warning">{failed} sweep point(s) failed and are not plotted.</Alert>}
    </Stack>
  );
}
