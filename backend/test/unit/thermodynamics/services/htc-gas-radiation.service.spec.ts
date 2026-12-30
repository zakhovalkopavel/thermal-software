import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { BodyGeometry } from '../../../../src/modules/thermodynamics/enums/body-geometry.enum';
import { TransferSide } from '../../../../src/modules/thermodynamics/enums/transfer-side.enum';
import { HtcGasRadiationService } from '../../../../src/modules/thermodynamics/services/htc-gas-radiation.service';
import { RadiationService } from '../../../../src/modules/thermodynamics/services/radiation.service';
import { MetalThermalService } from '../../../../src/modules/metals/services/metal-thermal.service';
import { RefractoryThermalService } from '../../../../src/modules/refractory/services/catalog/refractory-thermal.service';
import { DimensionlessInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { BodyGeometryHelper } from '../../../../src/modules/thermodynamics/utils/body-geometry';

function service(): HtcGasRadiationService {
  return new HtcGasRadiationService(
    new RadiationService(),
    new MetalThermalService(),
    new RefractoryThermalService(),
  );
}

const flue = (extra: Partial<DimensionlessInputDto> = {}): DimensionlessInputDto => ({
  geometry: FlowGeometry.PIPE_CIRCULAR,
  dimensions: { a: 0.05, L: 2 },
  fluid: 'gas_mix',
  composition: { N2: 0.72, CO2: 0.12, H2O: 0.1, O2: 0.06 },
  T_fluid_K: 1200,
  T_surface_K: 800,
  P_Pa: 101325,
  transferSide: TransferSide.Internal,
  surface: { emissivity: 0.8 },
  ...extra,
} as DimensionlessInputDto);

describe('HtcGasRadiationService', () => {
  it('splits convection and radiation for a CO2/H2O mixture in a pipe', () => {
    const split = service().split(flue(), 40)!;
    expect(split.h_conv_W_m2K).toBe(40);
    expect(split.h_rad_W_m2K).toBeGreaterThan(0);
    expect(split.h_W_m2K).toBeCloseTo(40 + split.h_rad_W_m2K!, 8);
    expect(split.meanBeamLength_m).toBeGreaterThan(0);
    expect((split.shareConv ?? 0) + (split.shareRad ?? 0)).toBeCloseTo(1, 8);
  });

  it('computes radiation for pure H2O and pure CO2', () => {
    const water = service().split(flue({
      fluid: 'H2O', composition: undefined, dimensions: { a: 0.05 },
    }), 25)!;
    const co2 = service().split(flue({
      fluid: 'CO2', composition: undefined, dimensions: { a: 0.05 },
    }), 25)!;
    expect(water.h_rad_W_m2K).toBeGreaterThan(0);
    expect(co2.h_rad_W_m2K).toBeGreaterThan(0);
  });

  it('uses catalogue metal emissivity when no scalar override is supplied', () => {
    const split = service().split(flue({
      surface: { surfaceMaterial: 'aisi_304', surfaceMaterialKind: 'metal' as never },
    }), 40)!;
    expect(split.h_rad_W_m2K).toBeGreaterThan(0);
  });

  it('skips radiation when surface temperature is missing', () => {
    const split = service().split(flue({ T_surface_K: undefined }), 40)!;
    expect(split.radiationSkippedReason).toMatch(/Surface temperature/i);
  });

  it('skips radiation when emissivity or beam length is missing', () => {
    const noEps = service().split(flue({ surface: undefined }), 40)!;
    expect(noEps.radiationSkippedReason).toMatch(/emissivity/i);
    expect(noEps.h_W_m2K).toBe(40);
    const external = service().split(flue({
      geometry: FlowGeometry.FLAT_PLATE,
      dimensions: { c: 0.5 },
      transferSide: TransferSide.External,
      gasRadiation: undefined,
    }), 40)!;
    expect(external.radiationSkippedReason).toMatch(/beam length/i);
  });

  it('skips named non-radiating gases', () => {
    const split = service().split(flue({
      fluid: 'N2', composition: undefined,
    }), 30)!;
    expect(split.radiationSkippedReason).toMatch(/H2O or CO2/i);
  });

  it('uses 3.6 V/S and sphere / cylinder / cube beam lengths', () => {
    const svc = service();
    const vs = svc.meanBeamLength(flue({
      geometry: FlowGeometry.FLAT_PLATE,
      transferSide: TransferSide.External,
      gasRadiation: { volume_m3: 1, area_m2: 6 },
    }));
    expect(vs).toBeCloseTo(3.6 * 1 / 6, 10);
    const sphere = svc.meanBeamLength(flue({
      geometry: FlowGeometry.SPHERE_FORCED,
      transferSide: TransferSide.External,
      gasRadiation: { bodyGeometry: BodyGeometry.SPHERE, dimensions: { a: 0.1 } },
    }));
    expect(sphere).toBeCloseTo(BodyGeometryHelper.meanBeamLength(BodyGeometry.SPHERE, { a: 0.1 }), 10);
    const cylinder = svc.meanBeamLength(flue({
      geometry: FlowGeometry.CYLINDER_CROSSFLOW,
      transferSide: TransferSide.External,
      gasRadiation: { bodyGeometry: BodyGeometry.CYLINDER, dimensions: { a: 0.05, b: 0.2 } },
    }));
    expect(cylinder).toBeCloseTo(
      BodyGeometryHelper.meanBeamLength(BodyGeometry.CYLINDER, { a: 0.05, b: 0.2 }),
      10,
    );
    const cube = svc.meanBeamLength(flue({
      geometry: FlowGeometry.FLAT_PLATE,
      transferSide: TransferSide.External,
      gasRadiation: { bodyGeometry: BodyGeometry.CUBE, dimensions: { a: 0.2 } },
    }));
    expect(cube).toBeCloseTo(BodyGeometryHelper.meanBeamLength(BodyGeometry.CUBE, { a: 0.2 }), 10);
  });
});
