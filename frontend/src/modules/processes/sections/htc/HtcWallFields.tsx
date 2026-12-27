import { MenuItem, Stack, TextField } from '@mui/material';

const DUCT_WALL = new Set([
  'duct_square',
  'duct_rectangular',
  'duct_triangular',
  'pipe_annulus',
  'parallel_plates',
  'pipe_circular',
  'helical_coil',
]);

export function HtcWallFields({
  geometry,
  wallCondition,
  heatedWall,
  onWall,
  onHeated,
}: {
  geometry: string;
  wallCondition: string;
  heatedWall: string;
  onWall: (value: string) => void;
  onHeated: (value: string) => void;
}) {
  if (!DUCT_WALL.has(geometry)) return null;
  const heated = geometry === 'pipe_annulus' || geometry === 'parallel_plates';
  return (
    <Stack spacing={2}>
      <TextField
        select
        size="small"
        fullWidth
        label="Wall condition"
        value={wallCondition}
        onChange={(event) => onWall(event.target.value)}
        helperText="Default uniform wall temperature"
      >
        <MenuItem value="">Auto / uniform T</MenuItem>
        <MenuItem value="uniform_T">Uniform temperature</MenuItem>
        <MenuItem value="uniform_q">Uniform heat flux</MenuItem>
      </TextField>
      {heated && (
        <TextField
          select
          size="small"
          fullWidth
          label="Heated wall"
          value={heatedWall}
          onChange={(event) => onHeated(event.target.value)}
          helperText={geometry === 'pipe_annulus' ? 'Default inner wall' : 'Default both walls'}
        >
          <MenuItem value="">Default</MenuItem>
          {geometry === 'pipe_annulus' && <MenuItem value="inner">Inner</MenuItem>}
          {geometry === 'pipe_annulus' && <MenuItem value="outer">Outer</MenuItem>}
          {geometry === 'parallel_plates' && <MenuItem value="both">Both</MenuItem>}
          {geometry === 'parallel_plates' && <MenuItem value="one">One</MenuItem>}
        </TextField>
      )}
    </Stack>
  );
}
