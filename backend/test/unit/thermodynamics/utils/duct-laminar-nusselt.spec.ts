import { DuctLaminarNusselt } from '../../../../src/modules/thermodynamics/utils/duct-laminar-nusselt';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { WallCondition } from '../../../../src/modules/thermodynamics/enums/wall-condition.enum';
import { HeatedWall } from '../../../../src/modules/thermodynamics/enums/heated-wall.enum';
import { CorrelationAuto } from '../../../../src/modules/thermodynamics/utils/correlation-auto';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { FlowRegime } from '../../../../src/modules/thermodynamics/types/flow-regime.type';
import { DimensionlessInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { RECTANGLE_DUCT_NU_TABLE } from '../data/rectangle-duct-nu-table.data';

describe('DuctLaminarNusselt', () => {
  it('returns the printed square, plate, and annulus limits', () => {
    const square = RECTANGLE_DUCT_NU_TABLE.table530FourWall.find((row) => row.aspect === 1);
    const plates = RECTANGLE_DUCT_NU_TABLE.table530FourWall.find((row) => row.aspect === 0);
    const oneWall = RECTANGLE_DUCT_NU_TABLE.table530OneWallPlates.find((row) => row.aspect === 0);
    expect(DuctLaminarNusselt.evaluate(
      FlowGeometry.DUCT_SQUARE, { a: 0.02 }, undefined, undefined,
    ).Nu).toBeCloseTo(square?.nuT ?? Number.NaN, 1);
    expect(DuctLaminarNusselt.evaluate(
      FlowGeometry.PARALLEL_PLATES, { a: 0.2, b: 0.01 }, undefined, undefined,
    ).Nu).toBe(plates?.nuT);
    expect(DuctLaminarNusselt.evaluate(
      FlowGeometry.PARALLEL_PLATES, { a: 0.2, b: 0.01 }, WallCondition.UniformQ, HeatedWall.One,
    ).Nu).toBe(oneWall?.nuH1);
    const annulus = DuctLaminarNusselt.evaluate(
      FlowGeometry.PIPE_ANNULUS, { a: 0.025, b: 0.1 }, undefined, undefined,
    );
    expect(annulus.Nu).toBeCloseTo(7.3708, 4);
    expect(annulus.warning).toMatch(/inner wall/);
    expect(DuctLaminarNusselt.evaluate(
      FlowGeometry.DUCT_TRIANGULAR, { a: 0.03 }, undefined, undefined,
    ).Nu).toBe(2.47);
  });

  it('refuses ellipse laminar Auto and uses Hausen on scalene and trapezoid', () => {
    const dto = { geometry: FlowGeometry.PIPE_CIRCULAR } as DimensionlessInputDto;
    expect(() => CorrelationAuto.best(
      FlowGeometry.DUCT_ELLIPTICAL, 500, FlowRegime.LAMINAR, dto,
    )).toThrow(/refused/);
    expect(CorrelationAuto.best(
      FlowGeometry.DUCT_SQUARE, 500, FlowRegime.LAMINAR, dto,
    )).toBe(CorrelationName.DuctLaminarDeveloped);
    expect(CorrelationAuto.best(
      FlowGeometry.PIPE_CIRCULAR, 500, FlowRegime.LAMINAR, dto,
    )).toBe(CorrelationName.Mills);
    expect(CorrelationAuto.best(
      FlowGeometry.DUCT_TRAPEZOIDAL, 500, FlowRegime.LAMINAR, dto,
    )).toBe(CorrelationName.Mills);
    expect(CorrelationAuto.best(
      FlowGeometry.DUCT_TRIANGULAR_SCALENE, 500, FlowRegime.LAMINAR, dto,
    )).toBe(CorrelationName.Mills);
  });
});
