import { Alert, Box, Button, IconButton, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { CalculateButton, NumberField, TemperatureField } from '@/shared/ui/calc';
import { SOLUTIONS_UI } from './constants/solutions-ui.constants';
import { SaltPicker } from './SaltPicker';
import type { SolutionConditionsFormProps } from './types/solution-conditions-form-props.type';
import type { SolutionTemperatureUnit } from './types/solution-temperature-unit.type';

export function SolutionConditionsForm({
  salts,
  rows,
  onRowsChange,
  temperature,
  onTemperatureChange,
  temperatureUnit,
  onTemperatureUnitChange,
  pressure_atm,
  onPressureChange,
  onCalculate,
  loading,
  formError,
}: SolutionConditionsFormProps) {
  const selected = rows.flatMap((row) => (row.formula ? [row.formula] : []));
  const saltTotal = rows.reduce((sum, row) => sum + (row.massPercent ?? 0), 0);
  const waterPercent = 100 - saltTotal;

  return (
    <Stack
      spacing={2}
      component="form"
      onSubmit={(event) => {
        event.preventDefault();
        onCalculate();
      }}
    >
      <Typography variant="subtitle2">Salts</Typography>
      <Typography variant="caption" color="text.secondary">
        {SOLUTIONS_UI.saltPickerHint}
      </Typography>
      {rows.map((row, index) => (
        <Stack key={index} spacing={1}>
          <Stack direction="row" spacing={1} alignItems="flex-start">
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <SaltPicker
                salts={salts}
                value={row.formula}
                excludeFormulas={selected.filter((formula) => formula !== row.formula)}
                onChange={(formula) =>
                  onRowsChange(rows.map((item, i) => (i === index ? { ...item, formula } : item)))
                }
                label={index === 0 ? 'Salt' : 'Additional salt'}
              />
            </Box>
            {index > 0 && (
              <IconButton aria-label="Remove salt" onClick={() => onRowsChange(rows.filter((_, i) => i !== index))}>
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            )}
          </Stack>
          <NumberField
            label="Mass"
            unit={SOLUTIONS_UI.massPercentUnit}
            value={row.massPercent}
            min={0}
            max={100}
            onChange={(massPercent) =>
              onRowsChange(rows.map((item, i) => (i === index ? { ...item, massPercent } : item)))
            }
          />
        </Stack>
      ))}
      {rows.length < SOLUTIONS_UI.maxSalts && (
        <Box>
          <Button
            size="small"
            startIcon={<AddIcon />}
            onClick={() => onRowsChange([...rows, { formula: null, massPercent: SOLUTIONS_UI.defaultMassPercent }])}
          >
            Add salt
          </Button>
        </Box>
      )}
      <Typography variant="body2" color={waterPercent > 0 ? 'text.secondary' : 'error'}>
        Water remainder: {Number.isFinite(waterPercent) ? waterPercent.toFixed(2) : '—'} wt%
      </Typography>
      <Typography variant="subtitle2">Conditions</Typography>
      <ToggleButtonGroup
        size="small"
        exclusive
        value={temperatureUnit}
        onChange={(_, unit: SolutionTemperatureUnit | null) => unit && onTemperatureUnitChange(unit)}
      >
        <ToggleButton value="C">°C</ToggleButton>
        <ToggleButton value="K">K</ToggleButton>
      </ToggleButtonGroup>
      <TemperatureField unit={temperatureUnit} value={temperature} onChange={onTemperatureChange} />
      <NumberField label="Pressure" unit="atm" value={pressure_atm} min={0.01} onChange={onPressureChange} />
      {formError && <Alert severity="warning">{formError}</Alert>}
      <Box>
        <CalculateButton loading={loading} disabled={!rows.some((row) => row.formula)} />
      </Box>
    </Stack>
  );
}
