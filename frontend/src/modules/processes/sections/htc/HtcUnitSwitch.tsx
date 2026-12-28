import { Stack, ToggleButton, ToggleButtonGroup } from '@mui/material';
import type { HtcPressureUnit } from './types/htc-pressure-unit.type';
import type { HtcTemperatureUnit } from './types/htc-temperature-unit.type';

export function HtcUnitSwitch({
  temperatureUnit,
  pressureUnit,
  onTemperatureUnit,
  onPressureUnit,
}: {
  temperatureUnit: HtcTemperatureUnit;
  pressureUnit: HtcPressureUnit;
  onTemperatureUnit: (unit: HtcTemperatureUnit) => void;
  onPressureUnit: (unit: HtcPressureUnit) => void;
}) {
  return (
    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={temperatureUnit}
        onChange={(_, unit: HtcTemperatureUnit | null) => unit && onTemperatureUnit(unit)}
      >
        <ToggleButton value="K">K</ToggleButton>
        <ToggleButton value="C">°C</ToggleButton>
      </ToggleButtonGroup>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={pressureUnit}
        onChange={(_, unit: HtcPressureUnit | null) => unit && onPressureUnit(unit)}
      >
        <ToggleButton value="Pa">Pa</ToggleButton>
        <ToggleButton value="bar">bar</ToggleButton>
      </ToggleButtonGroup>
    </Stack>
  );
}
