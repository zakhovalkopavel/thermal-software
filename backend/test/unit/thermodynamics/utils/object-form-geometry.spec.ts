import { ObjectFormGeometry } from '../../../../src/modules/thermodynamics/utils/object-form-geometry';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FlowRegime } from '../../../../src/modules/thermodynamics/types/flow-regime.type';
import { DimensionlessInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { CorrelationAuto } from '../../../../src/modules/thermodynamics/utils/correlation-auto';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { ChannelGeometryHelper } from '../../../../src/modules/thermodynamics/utils/channel-geometry';

const plate = (overrides: Partial<DimensionlessInputDto> = {}): DimensionlessInputDto =>
  ({
    geometry: FlowGeometry.VERTICAL_PLATE,
    dimensions: { b: 0.4 },
    T_fluid_K: 300,
    T_surface_K: 330,
    w_m_s: 0,
    ...overrides,
  }) as DimensionlessInputDto;

describe('ObjectFormGeometry', () => {
  it('keeps a vertical plate on the natural key when velocity is zero', () => {
    expect(ObjectFormGeometry.fromVelocity(plate()).geometry).toBe(FlowGeometry.VERTICAL_PLATE);
  });

  it('maps a vertical plate with flow onto mixed convection before the buoyancy gate', () => {
    expect(ObjectFormGeometry.fromVelocity(plate({ w_m_s: 2 })).geometry)
      .toBe(FlowGeometry.MIXED_PLATE_VERTICAL);
  });

  it('maps mixed plate flow with a weak buoyancy ratio onto a flat plate and copies height to c', () => {
    const mixed = ObjectFormGeometry.fromVelocity(plate({ w_m_s: 8 }));
    const forced = ObjectFormGeometry.fromBuoyancy(mixed, 2e5, 100);
    expect(forced.geometry).toBe(FlowGeometry.FLAT_PLATE);
    expect(forced.dimensions?.c).toBe(0.4);
  });

  it('returns a vertical plate when Gr/Re² is natural-dominated', () => {
    const mixed = ObjectFormGeometry.fromVelocity(plate({ w_m_s: 0.05 }));
    expect(ObjectFormGeometry.fromBuoyancy(mixed, 100, 2e6).geometry)
      .toBe(FlowGeometry.VERTICAL_PLATE);
  });

  it('maps a sphere and a horizontal cylinder from velocity', () => {
    expect(ObjectFormGeometry.fromVelocity({
      geometry: FlowGeometry.SPHERE_NATURAL, dimensions: { a: 0.02 }, w_m_s: 0,
    } as DimensionlessInputDto).geometry).toBe(FlowGeometry.SPHERE_NATURAL);
    expect(ObjectFormGeometry.fromVelocity({
      geometry: FlowGeometry.SPHERE_NATURAL, dimensions: { a: 0.02 }, w_m_s: 3,
    } as DimensionlessInputDto).geometry).toBe(FlowGeometry.SPHERE_FORCED);
    expect(ObjectFormGeometry.fromVelocity({
      geometry: FlowGeometry.HORIZONTAL_CYLINDER, dimensions: { a: 0.02 }, w_m_s: 3,
    } as DimensionlessInputDto).geometry).toBe(FlowGeometry.CYLINDER_CROSSFLOW);
  });

  it('maps a circular pipe with flow onto mixed pipe convection', () => {
    expect(ObjectFormGeometry.fromVelocity({
      geometry: FlowGeometry.PIPE_CIRCULAR, dimensions: { a: 0.05 }, w_m_s: 1,
      T_fluid_K: 300, T_surface_K: 320,
    } as DimensionlessInputDto).geometry).toBe(FlowGeometry.MIXED_PIPE_VERTICAL);
  });

  it('honours a forced natural regime', () => {
    expect(ObjectFormGeometry.fromVelocity(plate({
      w_m_s: 4, forceRegime: FlowRegime.NATURAL,
    })).geometry).toBe(FlowGeometry.VERTICAL_PLATE);
  });

  it('uses plate height as the mixed vertical-plate length', () => {
    expect(ChannelGeometryHelper.characteristicLength(
      FlowGeometry.MIXED_PLATE_VERTICAL, { b: 0.4 },
    )).toBe(0.4);
  });

  it('keeps Churchill–Chu Auto on a still vertical plate', () => {
    expect(CorrelationAuto.best(
      FlowGeometry.VERTICAL_PLATE, 0, FlowRegime.NATURAL, plate(),
    )).toBe(CorrelationName.ChurchillChu);
  });

  it('maps a vertical cylinder from velocity onto mixed plate convection', () => {
    expect(ObjectFormGeometry.fromVelocity({
      geometry: FlowGeometry.VERTICAL_CYLINDER,
      dimensions: { a: 0.02, b: 0.4 },
      w_m_s: 0,
    } as DimensionlessInputDto).geometry).toBe(FlowGeometry.VERTICAL_CYLINDER);
    expect(ObjectFormGeometry.fromVelocity({
      geometry: FlowGeometry.VERTICAL_CYLINDER,
      dimensions: { a: 0.02, b: 0.4 },
      w_m_s: 4,
      T_fluid_K: 300,
      T_surface_K: 330,
    } as DimensionlessInputDto).geometry).toBe(FlowGeometry.MIXED_PLATE_VERTICAL);
  });

  it('returns a vertical cylinder or crossflow from the buoyancy gate', () => {
    const cylinder = {
      geometry: FlowGeometry.VERTICAL_CYLINDER,
      dimensions: { a: 0.02, b: 0.4 },
      w_m_s: 4,
      T_fluid_K: 300,
      T_surface_K: 330,
    } as DimensionlessInputDto;
    expect(ObjectFormGeometry.fromBuoyancy(cylinder, 100, 2e6).geometry)
      .toBe(FlowGeometry.VERTICAL_CYLINDER);
    expect(ObjectFormGeometry.fromBuoyancy(cylinder, 2e5, 100).geometry)
      .toBe(FlowGeometry.CYLINDER_CROSSFLOW);
  });

  it('uses plate length when a flowing vertical cylinder has no radius', () => {
    const mapped = ObjectFormGeometry.fromBuoyancy({
      geometry: FlowGeometry.VERTICAL_CYLINDER,
      dimensions: { b: 0.4 },
      w_m_s: 8,
    } as DimensionlessInputDto, 2e5, 100);
    expect(mapped.geometry).toBe(FlowGeometry.FLAT_PLATE);
    expect(mapped.dimensions?.c).toBe(0.4);
  });

  it('maps a flowing horizontal plate onto a flat plate and copies length to c', () => {
    const mapped = ObjectFormGeometry.fromVelocity({
      geometry: FlowGeometry.HORIZONTAL_PLATE_HOT_UP,
      dimensions: { a: 0.4, b: 0.2 },
      w_m_s: 5,
    } as DimensionlessInputDto);
    expect(mapped.geometry).toBe(FlowGeometry.FLAT_PLATE);
    expect(mapped.dimensions?.c).toBe(0.4);
  });

  it('maps a flowing inclined plate onto a flat plate and copies length to c', () => {
    const mapped = ObjectFormGeometry.fromVelocity({
      geometry: FlowGeometry.INCLINED_PLATE,
      dimensions: { b: 0.5, angle_deg: 30 },
      w_m_s: 5,
    } as DimensionlessInputDto);
    expect(mapped.geometry).toBe(FlowGeometry.FLAT_PLATE);
    expect(mapped.dimensions?.c).toBe(0.5);
  });
});
