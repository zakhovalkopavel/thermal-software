import { HtcCorrelationRankService } from '../../../../src/modules/thermodynamics/services/htc-correlation-rank.service';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { CorrelationValidity } from '../../../../src/modules/thermodynamics/utils/correlation-validity';
import { CORRELATION_VALIDITY } from '../../../../src/modules/thermodynamics/constants/correlation-validity.constants';

describe('HtcCorrelationRankService', () => {
  const ranker = new HtcCorrelationRankService();

  it('places a range-valid Auto key first and then in-range keys by fluid Pr fit', () => {
    const ranked = ranker.rank(FlowGeometry.PIPE_CIRCULAR, 15000, 0.7, 0, CorrelationName.Gnielinski);
    expect(ranked[0].name).toBe(CorrelationName.Gnielinski);
    expect(ranked[0].auto).toBe(true);
    expect(ranked[0].rank).toBe(1);
    const inRange = ranked.filter((item) => item.rangeValid && !item.auto);
    const bounded = inRange.filter((item) => CORRELATION_VALIDITY[item.name]?.Pr);
    const unbounded = inRange.filter((item) => !CORRELATION_VALIDITY[item.name]?.Pr);
    expect(inRange.map((item) => item.name)).toEqual([
      ...bounded.map((item) => item.name),
      ...unbounded.map((item) => item.name),
    ]);
    expect(bounded.every((item) => {
      const pr = CORRELATION_VALIDITY[item.name]?.Pr;
      return Boolean(pr && 0.7 >= pr[0] && 0.7 <= pr[1]);
    })).toBe(true);
  });

  it('places the form-selected key first, then Auto, then the remaining in-range keys', () => {
    const ranked = ranker.rank(
      FlowGeometry.PIPE_CIRCULAR,
      15000,
      0.7,
      0,
      CorrelationName.Gnielinski,
      CorrelationName.DittusBoelter,
    );
    expect(ranked[0].name).toBe(CorrelationName.DittusBoelter);
    expect(ranked[1].name).toBe(CorrelationName.Gnielinski);
    expect(ranked[1].auto).toBe(true);
  });

  it('ranks out-of-range keys after in-range keys', () => {
    const ranked = ranker.rank(FlowGeometry.PIPE_CIRCULAR, 15000, 0.7, 0, CorrelationName.Gnielinski);
    const firstOut = ranked.findIndex((item) => !item.rangeValid);
    const lastIn = [...ranked].reverse().findIndex((item) => item.rangeValid);
    if (firstOut >= 0) {
      expect(ranked.slice(firstOut).every((item) => !item.rangeValid || item.auto)).toBe(true);
      expect(lastIn).toBeGreaterThanOrEqual(0);
    }
    expect(ranked.every((item, index) => item.rank === index + 1)).toBe(true);
  });

  it('keeps catalogue order when two in-range keys share the same fluid fit', () => {
    const catalogue = CorrelationValidity.availableCorrelations(FlowGeometry.CYLINDER_CROSSFLOW);
    const ranked = ranker.rank(
      FlowGeometry.CYLINDER_CROSSFLOW,
      1000,
      0.7,
      0,
      CorrelationName.ChurchillBernstein,
    );
    const unbounded = ranked
      .filter((item) => item.rangeValid && !item.auto && !CORRELATION_VALIDITY[item.name]?.Pr)
      .map((item) => item.name);
    expect(unbounded).toEqual(catalogue.filter((name) => unbounded.includes(name)));
  });
});
