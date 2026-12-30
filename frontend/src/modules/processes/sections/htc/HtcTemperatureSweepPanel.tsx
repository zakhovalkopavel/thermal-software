import { Alert, Button, LinearProgress, Stack } from '@mui/material';
import { NumberField } from '@/shared/ui/calc';
import { HTC_UI } from './constants/htc-ui.constants';
import { htcDisplayToSi } from './mappers/htc-display-to-si.mapper';
import { htcSiToDisplay } from './mappers/htc-si-to-display.mapper';
import { htcTemperatureUnitLabel } from './mappers/htc-temperature-unit-label.mapper';
import type { HtcUnits } from './types/htc-units.type';
import type { TemperatureSweepDraft } from './types/temperature-sweep-draft.type';

export function HtcTemperatureSweepPanel({
  sweep,
  units,
  loading,
  error,
  failed,
  onSweep,
  onRun,
}: {
  sweep: TemperatureSweepDraft;
  units: HtcUnits;
  loading: boolean;
  error: string | null;
  failed: number;
  onSweep: (next: TemperatureSweepDraft) => void;
  onRun: () => void;
}) {
  const unit = htcTemperatureUnitLabel(units.temperature);
  const setSweepValue = (key: 'from_K' | 'to_K') => (value: number | null) =>
    onSweep({ ...sweep, [key]: htcDisplayToSi(key, value, units) });

  return (
    <Stack spacing={1}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
        <NumberField
          label="From"
          unit={unit}
          value={htcSiToDisplay('from_K', sweep.from_K, units)}
          onChange={setSweepValue('from_K')}
        />
        <NumberField
          label="To"
          unit={unit}
          value={htcSiToDisplay('to_K', sweep.to_K, units)}
          onChange={setSweepValue('to_K')}
        />
        <NumberField
          label="Points"
          value={sweep.points}
          onChange={(value) => onSweep({ ...sweep, points: value })}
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
