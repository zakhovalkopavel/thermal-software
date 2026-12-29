import { XYLineChart } from '@/shared/ui/charts';
import type { XYSeries } from '@/shared/ui/charts';
import { htcResultTemperature } from '../mappers/htc-result-temperature.mapper';
import { htcTemperatureUnitLabel } from '../mappers/htc-temperature-unit-label.mapper';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import type { TemperatureSweepPoint } from '../types/temperature-sweep-point.type';

export function HtcTemperatureChart({
  points,
  temperatureUnit,
  label = 'Medium temperature',
}: {
  points: TemperatureSweepPoint[];
  temperatureUnit: HtcTemperatureUnit;
  label?: string;
}) {
  const series: XYSeries[] = [
    {
      name: 'h',
      data: points.flatMap((point) =>
        point.result?.h_W_m2K == null
          ? []
          : [[htcResultTemperature(point.T_fluid_K, temperatureUnit), point.result.h_W_m2K] as [number, number]],
      ),
      unit: 'W/(m²·K)',
      emphasis: true,
      showMarkers: true,
    },
  ];
  return (
    <XYLineChart
      title={`Heat-transfer coefficient vs ${label.toLowerCase()}`}
      xAxis={{ title: label, unit: htcTemperatureUnitLabel(temperatureUnit) }}
      yAxes={[{ title: 'h', unit: 'W/(m²·K)' }]}
      series={series}
    />
  );
}
