import { CorrelationAuto } from '../../../../src/modules/thermodynamics/utils/correlation-auto';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FlowRegime } from '../../../../src/modules/thermodynamics/types/flow-regime.type';
import { DimensionlessInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/dimensionless-input.dto';

describe('CorrelationAuto', () => {
  const dto = { geometry: FlowGeometry.PIPE_CIRCULAR } as DimensionlessInputDto;

  it('selects Hausen, G1, and Gnielinski on a circular pipe', () => {
    expect(CorrelationAuto.best(FlowGeometry.PIPE_CIRCULAR, 1000, FlowRegime.LAMINAR, dto))
      .toBe(CorrelationName.Mills);
    expect(CorrelationAuto.best(FlowGeometry.PIPE_CIRCULAR, 2500, FlowRegime.TRANSITIONAL, dto))
      .toBe(CorrelationName.GnielinskiTurbulent);
    expect(CorrelationAuto.best(FlowGeometry.PIPE_CIRCULAR, 4000, FlowRegime.TURBULENT, dto))
      .toBe(CorrelationName.Gnielinski);
    expect(CorrelationAuto.best(FlowGeometry.PIPE_CIRCULAR, 5e4, FlowRegime.TURBULENT, dto, 0, 0.02))
      .toBe(CorrelationName.NotterSleicher);
    expect(CorrelationAuto.best(FlowGeometry.DUCT_TRAPEZOIDAL, 1000, FlowRegime.LAMINAR, dto))
      .toBe(CorrelationName.Mills);
    expect(CorrelationAuto.best(FlowGeometry.DUCT_TRIANGULAR_SCALENE, 1000, FlowRegime.LAMINAR, dto))
      .toBe(CorrelationName.Mills);
  });

  it('selects VDI G9, G3, and G10 Auto keys', () => {
    expect(CorrelationAuto.best(FlowGeometry.PACKED_BED, 100, FlowRegime.LAMINAR, dto))
      .toBe(CorrelationName.VdiG9PackedBed);
    expect(CorrelationAuto.best(FlowGeometry.HELICAL_COIL, 1000, FlowRegime.LAMINAR, dto))
      .toBe(CorrelationName.VdiG3Coil);
    expect(CorrelationAuto.best(FlowGeometry.IMPINGING_JET_SINGLE, 5000, FlowRegime.TURBULENT, dto))
      .toBe(CorrelationName.MartinJetSingle);
    expect(CorrelationAuto.best(FlowGeometry.IMPINGING_JET_ARRAY, 5000, FlowRegime.TURBULENT, dto))
      .toBe(CorrelationName.MartinJetArray);
  });

  it('keeps Ranz–Marshall unless isDiffusion is set', () => {
    expect(CorrelationAuto.best(FlowGeometry.SPHERE_FORCED, 100, FlowRegime.LAMINAR, dto))
      .toBe(CorrelationName.SphereRanzMarshall);
    expect(() => CorrelationAuto.best(
      FlowGeometry.SPHERE_FORCED, 100, FlowRegime.LAMINAR,
      { ...dto, isDiffusion: true },
    )).toThrow(/isDiffusion/);
  });

  it('refuses unsourced Auto geometries', () => {
    const refused: FlowGeometry[] = [
      FlowGeometry.CORRUGATED_PIPE,
      FlowGeometry.RIBBED_CHANNEL,
      FlowGeometry.ELLIPTICAL_CYLINDER,
      FlowGeometry.CONE_CROSSFLOW,
      FlowGeometry.ROTATING_DISK,
      FlowGeometry.ROTATING_CYLINDER,
    ];
    for (const geo of refused) {
      expect(() => CorrelationAuto.best(geo, 1e4, FlowRegime.TURBULENT, dto)).toThrow();
    }
  });

  it('selects documented natural and tube-bank Auto keys', () => {
    expect(CorrelationAuto.best(FlowGeometry.HORIZONTAL_PLATE_HOT_DOWN, 0, FlowRegime.NATURAL, dto))
      .toBe(CorrelationName.McAdamsHotDown);
    expect(CorrelationAuto.best(FlowGeometry.TUBE_BANK_STAGGERED, 2000, FlowRegime.TURBULENT, dto))
      .toBe(CorrelationName.Zukauskas);
    expect(CorrelationAuto.best(FlowGeometry.POOL_BOILING, 0, FlowRegime.NATURAL, dto))
      .toBe(CorrelationName.Rohsenow);
    expect(CorrelationAuto.best(FlowGeometry.FLUIDIZED_BED, 100, FlowRegime.LAMINAR, dto))
      .toBe(CorrelationName.MolerusFluidized);
    expect(CorrelationAuto.best(
      FlowGeometry.FLUIDIZED_BED, 100, FlowRegime.LAMINAR,
      { ...dto, phase: 'liquid' } as DimensionlessInputDto,
    )).toBe(CorrelationName.VdiM5LiquidFluidized);
    expect(CorrelationAuto.best(FlowGeometry.FLOW_BOILING_IN_TUBE, 0, FlowRegime.LAMINAR, dto))
      .toBe(CorrelationName.GungorWinterton);
    expect(CorrelationAuto.best(FlowGeometry.CONDENSATION_IN_TUBE, 0, FlowRegime.LAMINAR, dto))
      .toBe(CorrelationName.ShahCondensation);
    expect(CorrelationAuto.best(FlowGeometry.CONDENSATION_SPHERE, 0, FlowRegime.LAMINAR, dto))
      .toBe(CorrelationName.NusseltCondensation);
    expect(CorrelationAuto.best(FlowGeometry.FILM_BOILING_HORIZONTAL_PLATE, 0, FlowRegime.LAMINAR, dto))
      .toBe(CorrelationName.BerensonFilmPlate);
  });
});
