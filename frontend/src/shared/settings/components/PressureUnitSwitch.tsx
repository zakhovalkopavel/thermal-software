import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import { PRESSURE_UNITS } from '@/shared/units/constants/pressure-units.constants';
import { useAppSettings } from '../hooks/useAppSettings';
import { appSettingsStore } from '../store/app-settings.store';
import type { PressureUnit } from '../types/pressure-unit.type';

const UNITS = Object.keys(PRESSURE_UNITS) as PressureUnit[];

/** Pressure unit of the whole application. */
export function PressureUnitSwitch() {
  const { pressureUnit } = useAppSettings();
  return (
    <ToggleButtonGroup
      size="small"
      exclusive
      aria-label="Pressure unit"
      value={pressureUnit}
      onChange={(_, unit: PressureUnit | null) => unit && appSettingsStore.set({ pressureUnit: unit })}
    >
      {UNITS.map((unit) => (
        <ToggleButton key={unit} value={unit} sx={{ textTransform: 'none' }}>
          {PRESSURE_UNITS[unit].symbol}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
