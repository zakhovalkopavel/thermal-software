import { SolutionSweepAxis } from '../../../../src/modules/solutions/enums/solution-sweep-axis.enum';
import { SolutionSweepMeasurements } from '../../../../src/modules/solutions/utils/solution-sweep-measurements';
import { SolutionDataStore } from '../../../../src/modules/heat-treatment/utils/solution-data-store';

const ATMOSPHERE_PA = 101325;
const ROOM_K = 293.15;

describe('SolutionSweepMeasurements', () => {
  beforeEach(() => {
    SolutionDataStore.resetCache();
  });

  it('keeps NaCl surface-tension measurements on the 20 °C concentration slice', () => {
    const series = SolutionSweepMeasurements.series(
      'NaCl',
      ATMOSPHERE_PA,
      SolutionSweepAxis.MassFraction,
      ROOM_K,
      0.1,
      0.02,
      0.25,
    );
    expect(series.surfaceTension.length).toBeGreaterThan(1);
    expect(series.surfaceTension.every((point) => (
      Math.abs(point.temperatureK - ROOM_K) <= 0.05
      && point.massFraction >= 0.02
      && point.massFraction <= 0.25
    ))).toBe(true);
    for (let i = 1; i < series.surfaceTension.length; i += 1) {
      expect(series.surfaceTension[i].massFraction)
        .toBeGreaterThanOrEqual(series.surfaceTension[i - 1].massFraction);
    }
  });

  it('drops measurements whose fixed temperature is outside the match window', () => {
    const series = SolutionSweepMeasurements.series(
      'NaCl',
      ATMOSPHERE_PA,
      SolutionSweepAxis.MassFraction,
      ROOM_K + 5,
      0.1,
      0.02,
      0.25,
    );
    expect(series.surfaceTension.every((point) => Math.abs(point.temperatureK - (ROOM_K + 5)) <= 0.05))
      .toBe(true);
  });
});
