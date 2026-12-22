import { useMemo } from 'react';
import { MenuItem, Stack, TextField } from '@mui/material';
import { XYLineChart } from '@/shared/ui/charts';
import type { PlotLine, XYLineChartProps } from '@/shared/ui/charts';
import { SOLUTION_RESULT_PROPERTIES } from '../constants/solution-result-properties.constants';
import { toSolutionSweepMarkers } from '../mappers/solution-sweep-markers.mapper';
import { toSolutionSweepSeries } from '../mappers/solution-sweep-series.mapper';
import type { SolutionPlotProperty } from '../types/solution-plot-property.type';
import type { SolutionPropertySweepResult } from '../types/solution-property-sweep-result.type';

const PLOT_KEYS: SolutionPlotProperty[] = [
  'waterActivity',
  'meanIonicActivityCoefficient',
  'density',
  'viscosity',
  'thermalConductivity',
  'heatCapacity',
  'surfaceTension',
];

export function SolutionPropertyChart({
  title,
  sweep,
  property,
  onPropertyChange,
  marker,
}: {
  title: string;
  sweep: SolutionPropertySweepResult;
  property: SolutionPlotProperty;
  onPropertyChange: (property: SolutionPlotProperty) => void;
  marker?: PlotLine;
}) {
  const series = useMemo(() => toSolutionSweepSeries(sweep, property), [sweep, property]);
  const markers = useMemo(() => toSolutionSweepMarkers(sweep, property), [sweep, property]);
  const xAxis: XYLineChartProps['xAxis'] = sweep.axis === 'temperature'
    ? { title: 'Temperature', unit: 'K' }
    : { title: 'Mass fraction', unit: '1' };
  const label = SOLUTION_RESULT_PROPERTIES.find((row) => row.key === property)?.label ?? property;

  return (
    <Stack spacing={1}>
      <TextField
        select
        size="small"
        label="Plotted property"
        value={property}
        onChange={(event) => onPropertyChange(event.target.value as SolutionPlotProperty)}
      >
        {PLOT_KEYS.map((key) => (
          <MenuItem key={key} value={key}>
            {SOLUTION_RESULT_PROPERTIES.find((row) => row.key === key)?.label ?? key}
          </MenuItem>
        ))}
      </TextField>
      <XYLineChart
        title={title}
        xAxis={xAxis}
        yAxes={[{ title: label }]}
        series={series}
        markers={markers}
        tooltipShared={false}
        xPlotLines={marker ? [marker] : undefined}
      />
    </Stack>
  );
}
