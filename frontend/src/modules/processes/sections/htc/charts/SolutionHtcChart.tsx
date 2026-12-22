import { XYLineChart } from '@/shared/ui/charts';
import type { XYSeries } from '@/shared/ui/charts';
import type { SolutionHtcSweepResult } from '../types/solution-htc-sweep-result.type';

export function SolutionHtcChart({
  sweep,
  axis,
}: {
  sweep: SolutionHtcSweepResult;
  axis: 'temperature' | 'massFraction';
}) {
  const toX = (point: SolutionHtcSweepResult['primary'][number]) =>
    axis === 'temperature' ? point.temperatureK : point.massFraction;
  const series: XYSeries[] = [
    {
      name: sweep.primary[0]?.solute ?? 'Solution',
      data: sweep.primary.flatMap((point) =>
        point.h_W_m2K === null ? [] : [[toX(point), point.h_W_m2K] as [number, number]],
      ),
    },
  ];
  if (sweep.comparison) {
    series.push({
      name: sweep.comparison[0]?.solute ?? 'Comparison',
      data: sweep.comparison.flatMap((point) =>
        point.h_W_m2K === null ? [] : [[toX(point), point.h_W_m2K] as [number, number]],
      ),
    });
  }
  return (
    <XYLineChart
      title={axis === 'temperature' ? 'HTC versus bath temperature' : 'HTC versus concentration'}
      xAxis={axis === 'temperature' ? { title: 'Bath temperature', unit: 'K' } : { title: 'Mass fraction' }}
      yAxes={[{ title: 'h', unit: 'W/(m²·K)' }]}
      series={series}
    />
  );
}
