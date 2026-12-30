import { MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { HTC_REGIME } from './constants/htc-regime.constants';
import type { FlowGeometryInfo } from './types/flow-geometry-info.type';
import type { HtcRegime } from './types/htc-regime.type';

export function HtcRegimeSwitch({
  regime,
  geometry,
  geometries,
  solutionMode,
  onRegime,
  onGeometry,
}: {
  regime: HtcRegime;
  geometry: string;
  geometries: FlowGeometryInfo[];
  solutionMode: boolean;
  onRegime: (regime: HtcRegime) => void;
  onGeometry: (key: string) => void;
}) {
  const options = solutionMode ? HTC_REGIME.solutionOptions : HTC_REGIME.options;
  const film = (HTC_REGIME.filmGeometries as readonly string[]).includes(geometry);
  const condensation = (HTC_REGIME.condensationGeometries as readonly string[]).includes(geometry);
  const geometryChoices = solutionMode || regime === 'convection'
    ? geometries.filter(
        (item) =>
          item.key !== HTC_REGIME.nucleateGeometry
          && !(HTC_REGIME.filmGeometries as readonly string[]).includes(item.key)
          && !(HTC_REGIME.condensationGeometries as readonly string[]).includes(item.key),
      )
    : regime === 'film'
      ? geometries.filter((item) => (HTC_REGIME.filmGeometries as readonly string[]).includes(item.key))
      : regime === 'condensation'
        ? geometries.filter((item) => (HTC_REGIME.condensationGeometries as readonly string[]).includes(item.key))
        : geometries.filter((item) => item.key === HTC_REGIME.nucleateGeometry);

  return (
    <Stack spacing={1}>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={regime}
        onChange={(_, next: HtcRegime | null) => {
          if (next) onRegime(next);
        }}
      >
        {options.map((item) => (
          <ToggleButton key={item.value} value={item.value}>
            {item.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      {(solutionMode || regime === 'convection' || regime === 'film' || regime === 'condensation' || film || condensation) && (
        <TextField
          select
          size="small"
          fullWidth
          label="Geometry"
          value={geometryChoices.some((item) => item.key === geometry) ? geometry : ''}
          onChange={(event) => onGeometry(event.target.value)}
          helperText={geometry}
        >
          {geometryChoices.map((item) => (
            <MenuItem key={item.key} value={item.key}>
              {item.description}
            </MenuItem>
          ))}
        </TextField>
      )}
    </Stack>
  );
}
