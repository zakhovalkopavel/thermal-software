import { useMemo, useState } from 'react';
import { Alert, Stack } from '@mui/material';
import { SOLUTIONS_UI } from './constants/solutions-ui.constants';
import { SolutionPropertyChart } from './charts/SolutionPropertyChart';
import { useSolutionSweep } from './hooks/useSolutionSweep';
import { solutionSweepRange } from './mappers/solution-sweep-range.mapper';
import type { SolutionCalculateRequest } from './types/solution-calculate-request.type';
import type { SolutionPlotProperty } from './types/solution-plot-property.type';
import type { SolutionPropertyResult } from './types/solution-property-result.type';
import type { SolutionTemperatureUnit } from './types/solution-temperature-unit.type';

export function SolutionPropertyPlots({
  request,
  result,
  temperatureUnit,
}: {
  request: Extract<SolutionCalculateRequest, { kind: 'single' }>;
  result: SolutionPropertyResult;
  temperatureUnit: SolutionTemperatureUnit;
}) {
  const [property, setProperty] = useState<SolutionPlotProperty>(
    SOLUTIONS_UI.defaultPlotProperty as SolutionPlotProperty,
  );
  const temperatureRange = useMemo(() => solutionSweepRange(result, 'temperature'), [result]);
  const concentrationRange = useMemo(() => solutionSweepRange(result, 'massFraction'), [result]);
  const temperatureSweep = useSolutionSweep({
    solute: request.solute,
    pressurePa: request.pressurePa,
    axis: 'temperature',
    massFraction: request.massFraction,
    from: temperatureRange.from,
    to: temperatureRange.to,
    pointCount: SOLUTIONS_UI.sweepPointCount,
  });
  const concentrationSweep = useSolutionSweep({
    solute: request.solute,
    pressurePa: request.pressurePa,
    axis: 'massFraction',
    temperatureK: request.temperatureK,
    from: concentrationRange.from,
    to: concentrationRange.to,
    pointCount: SOLUTIONS_UI.sweepPointCount,
  });

  return (
    <Stack spacing={2}>
      {(temperatureSweep.error || concentrationSweep.error) && (
        <Alert severity="warning">
          {(temperatureSweep.error ?? concentrationSweep.error)?.message}
        </Alert>
      )}
      {temperatureSweep.data && (
        <SolutionPropertyChart
          title="Property versus temperature"
          sweep={temperatureSweep.data}
          property={property}
          onPropertyChange={setProperty}
          marker={
            result.boilingTemperature.value !== null
              ? { value: result.boilingTemperature.value, label: 'Boiling' }
              : undefined
          }
          temperatureUnit={temperatureUnit}
        />
      )}
      {concentrationSweep.data && (
        <SolutionPropertyChart
          title="Property versus concentration"
          sweep={concentrationSweep.data}
          property={property}
          onPropertyChange={setProperty}
          marker={
            result.saturationConcentration.value !== null
              ? { value: result.saturationConcentration.value, label: 'Salt saturation' }
              : undefined
          }
          temperatureUnit={temperatureUnit}
        />
      )}
    </Stack>
  );
}
