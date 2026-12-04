import { useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import { NumberField, formatValue } from '@/shared/ui/calc';
import {
  MaterialPicker,
  useMaterialRangeAverage,
  useMaterialThermalProperties,
  WALL_MATERIAL_PICKER_KINDS,
} from '../../materials';
import type { MaterialPickerSelection } from '../../materials';
import { PROCESSES_UI } from '../constants/processes-ui.constants';
import { celsiusToKelvin } from '@/shared/utils/celsius-to-kelvin';
import { kelvinToCelsius } from '@/shared/utils/kelvin-to-celsius';
import type { MaterialPropertyLookupProps } from '../types/material-property-lookup-props.type';

export function MaterialPropertyLookup({
  title = 'Take λ from material',
  onApplyLambda,
  onApplyEmissivity,
  onApplyLambdaAndDiffusivity,
  defaultTemperature_C,
  kinds = WALL_MATERIAL_PICKER_KINDS,
}: MaterialPropertyLookupProps) {
  const [material, setMaterial] = useState<MaterialPickerSelection | null>(null);
  const diffusivityMode = onApplyLambdaAndDiffusivity !== undefined;
  const seedC =
    defaultTemperature_C != null && Number.isFinite(defaultTemperature_C)
      ? defaultTemperature_C
      : PROCESSES_UI.materialLookup.defaultTemperature_C;
  const [temperatureC, setTemperatureC] = useState<number | null>(seedC);

  useEffect(() => {
    if (defaultTemperature_C != null && Number.isFinite(defaultTemperature_C)) {
      setTemperatureC(defaultTemperature_C);
    }
  }, [defaultTemperature_C]);

  const T_K = temperatureC === null ? null : celsiusToKelvin(temperatureC);
  const temperatureReady = T_K !== null && T_K > 0;

  const range = useMaterialRangeAverage(
    diffusivityMode ? material : null,
    diffusivityMode ? T_K : null,
    diffusivityMode ? T_K : null,
  );
  const point = useMaterialThermalProperties(
    diffusivityMode ? null : material,
    diffusivityMode || temperatureC === null ? null : celsiusToKelvin(temperatureC),
  );

  const rangeData = range.data;
  const pointData = point.data;
  const isFetching = diffusivityMode ? range.isFetching : point.isFetching;
  const hasComputedDiffusivity =
    rangeData?.thermalDiffusivity_m2s != null && Number.isFinite(rangeData.thermalDiffusivity_m2s);
  const showDiffusivityResult = diffusivityMode && rangeData && !range.isError && hasComputedDiffusivity;
  const showDiffusivityWithoutA =
    diffusivityMode && rangeData && !range.isError && !hasComputedDiffusivity;
  const showPointResult =
    !diffusivityMode && pointData && pointData.lambda_WmK != null && Number.isFinite(pointData.lambda_WmK);

  return (
    <Paper variant="outlined" sx={{ p: 1.5 }}>
      <Stack spacing={1}>
        <Typography variant="subtitle2">{title}</Typography>
        <Stack direction="row" spacing={1}>
          <Box sx={{ flex: 1 }}>
            <MaterialPicker
              kinds={kinds}
              value={material}
              onChange={setMaterial}
              size="small"
              requireComputableDiffusivity={diffusivityMode}
              lambdaAtTemperature_K={diffusivityMode && temperatureReady ? T_K : null}
            />
          </Box>
          <Box sx={{ width: 130 }}>
            <NumberField label="Temperature" unit="°C" value={temperatureC} onChange={setTemperatureC} />
          </Box>
        </Stack>
        {diffusivityMode && (
          <Typography variant="caption" color="text.secondary">
            Pick T where λ is published. Materials need λ at that T plus standard ρ and Cp. Use fills
            conductivity; diffusivity a = λ/(ρ·Cp) is calculated. Fields above stay editable.
          </Typography>
        )}
        {isFetching && <CircularProgress size={20} />}
        {showDiffusivityResult && rangeData && (
          <Stack spacing={1}>
            <Typography variant="body2">
              λ = {formatValue(rangeData.lambda_WmK)} W/(m·K)
              {temperatureReady ? ` at ${formatValue(kelvinToCelsius(T_K as number))} °C` : ''}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {rangeData.density_kgm3 != null ? `ρ = ${formatValue(rangeData.density_kgm3)} kg/m³` : 'ρ —'}
              {rangeData.specificHeat_JkgK != null
                ? `, Cp = ${formatValue(rangeData.specificHeat_JkgK)} J/(kg·K)`
                : ', Cp —'}
              {` → a = ${formatValue(rangeData.thermalDiffusivity_m2s)} m²/s`}
            </Typography>
            {rangeData.notes?.length ? (
              <Alert severity="info">{rangeData.notes.join(' ')}</Alert>
            ) : null}
            <Button
              size="small"
              variant="contained"
              onClick={() => {
                onApplyLambdaAndDiffusivity?.({
                  lambda_WmK: rangeData.lambda_WmK,
                  thermalDiffusivity_m2s: rangeData.thermalDiffusivity_m2s as number,
                });
              }}
            >
              Use λ (a calculated)
            </Button>
          </Stack>
        )}
        {showDiffusivityWithoutA && (
          <Alert severity="warning">
            Diffusivity could not be calculated (need standard ρ and Cp). Pick another material, or
            set λ and a manually.
          </Alert>
        )}
        {showPointResult && pointData && (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Typography variant="body2">
              λ = {formatValue(pointData.lambda_WmK)} W/(m·K), ε = {formatValue(pointData.emissivity)}
            </Typography>
            <Button size="small" onClick={() => onApplyLambda(pointData.lambda_WmK)}>
              Use λ
            </Button>
            {onApplyEmissivity && pointData.emissivity != null && (
              <Button size="small" onClick={() => onApplyEmissivity(pointData.emissivity)}>
                Use ε
              </Button>
            )}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
