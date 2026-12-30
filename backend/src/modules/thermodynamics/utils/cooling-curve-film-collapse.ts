import { HeatTreatmentDataset } from '../../heat-treatment/utils/heat-treatment-dataset';
import { HeatTreatmentDatasetKind } from '../../heat-treatment/enums/heat-treatment-dataset-kind.enum';
import { QuenchCoolingCurve } from '../../heat-treatment/types/quench-cooling-curve.type';
import { LEIDENFROST } from '../constants/leidenfrost.constants';
import { CoolingCurveFilmRead } from '../types/cooling-curve-film-read.type';

/**
 * Reads film collapse from a stored cooling curve.
 * Minimum cooling rate between the first local peak and the later nucleate peak.
 */
export class CoolingCurveFilmCollapse {
  static read(curveId: string): CoolingCurveFilmRead | undefined {
    const curve = HeatTreatmentDataset.loadRecord<QuenchCoolingCurve>(
      HeatTreatmentDatasetKind.QuenchCoolingCurve,
      curveId,
    );
    if (!curve) return undefined;
    const temperature = CoolingCurveFilmCollapse.collapseTemperature(curve);
    return {
      curveId,
      ...(temperature !== undefined ? { temperature_K: temperature } : {}),
      noFilmStage: temperature === undefined,
      probeMaterial: curve.probe.material,
      probeDiameter_m: curve.probe.diameter,
      bathTemperature_K: curve.bathTemperature,
      quenchant: curve.quenchant,
      thermocouple: 'not printed on the stored curve',
    };
  }

  static collapseTemperature(curve: QuenchCoolingCurve): number | undefined {
    const series = curve.series;
    if (series.length < LEIDENFROST.coolingCurveMinPoints) return undefined;
    const rates: number[] = [];
    for (let i = 0; i < series.length - 1; i += 1) {
      const dt = series[i + 1].t - series[i].t;
      rates.push(dt > 0 ? (series[i].T - series[i + 1].T) / dt : 0);
    }
    const peaks = CoolingCurveFilmCollapse.localPeaks(rates)
      .filter((peak) => rates[peak] >= LEIDENFROST.coolingCurveNoiseRate_K_s);
    if (peaks.length < 2) return undefined;
    let main = peaks[0];
    for (const peak of peaks) {
      if (rates[peak] > rates[main]) main = peak;
    }
    const floor = rates[main] * LEIDENFROST.coolingCurvePeakFraction;
    const earlier = peaks.find((peak) => peak < main && rates[peak] >= floor);
    const later = peaks.find((peak) => peak > main && rates[peak] >= floor);
    const first = earlier ?? (later !== undefined ? main : undefined);
    const nucleate = earlier !== undefined ? main : later;
    if (first === undefined || nucleate === undefined || nucleate <= first + 1) return undefined;
    let minIndex = first + 1;
    for (let i = first + 1; i < nucleate; i += 1) {
      if (rates[i] < rates[minIndex]) minIndex = i;
    }
    if (!(rates[minIndex] < rates[first] && rates[minIndex] < rates[nucleate])) return undefined;
    return series[minIndex].T;
  }

  private static localPeaks(rates: number[]): number[] {
    const peaks: number[] = [];
    for (let i = 1; i < rates.length - 1; i += 1) {
      if (rates[i] > rates[i - 1] && rates[i] >= rates[i + 1]) peaks.push(i);
    }
    return peaks;
  }
}
