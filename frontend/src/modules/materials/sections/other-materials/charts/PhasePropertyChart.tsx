import { useMemo, useState } from 'react';
import { MenuItem, TextField } from '@mui/material';
import { XYLineChart } from '@/shared/ui/charts';
import type { ChartAxis, XYSeries } from '@/shared/ui/charts';
import { toPhasePropertyChartLabel } from '../mappers/phase-property-chart-label.mapper';
import { PhasePropertyLabel } from '../PhasePropertyLabel';
import type { PhasePropertyChartProps } from '../types/phase-property-chart-props.type';
import type { PhasePropertyKey } from '../types/phase-property-key.type';

const X_AXIS: ChartAxis = { title: 'T', quantity: 'temperature' };

export function PhasePropertyChart({ name, rows, properties }: PhasePropertyChartProps) {
  const [selectedKey, setSelectedKey] = useState<PhasePropertyKey | null>(null);
  const property = properties.find(({ key }) => key === selectedKey) ?? properties[0];
  const chartLabel = toPhasePropertyChartLabel(property);

  const yAxes = useMemo<ChartAxis[]>(
    () => [{ title: chartLabel, unit: property.unit, quantity: property.quantity, type: property.axis }],
    [chartLabel, property],
  );
  const series = useMemo<XYSeries[]>(
    () => [
      {
        name,
        data: rows.flatMap((row): [number, number][] => {
          const value = row[property.key];
          return value === undefined ? [] : [[row.T_K, value]];
        }),
      },
    ],
    [name, rows, property],
  );

  return (
    <XYLineChart
      title={`${chartLabel}(T)`}
      subtitle={property.axis === 'logarithmic' ? 'Logarithmic y-axis' : undefined}
      actions={
        <TextField
          select
          size="small"
          label="Property"
          value={property.key}
          onChange={(event) => setSelectedKey(event.target.value as PhasePropertyKey)}
          sx={{ minWidth: 120 }}
        >
          {properties.map((item) => (
            <MenuItem key={item.key} value={item.key}>
              <PhasePropertyLabel symbol={item.symbol} subscript={item.subscript} name={item.name} />
            </MenuItem>
          ))}
        </TextField>
      }
      xAxis={X_AXIS}
      yAxes={yAxes}
      series={series}
    />
  );
}
