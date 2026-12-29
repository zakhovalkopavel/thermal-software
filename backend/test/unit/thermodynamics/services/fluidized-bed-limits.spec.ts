import { ThermodynamicsFluidizedBedController } from '../../../../src/modules/thermodynamics/controllers/thermodynamics-fluidized-bed.controller';
import { DimensionlessInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { FluidizedBedFilmService } from '../../../../src/modules/thermodynamics/services/fluidized-bed-film.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { SolidPropertyService } from '../../../../src/modules/thermodynamics/services/solid-property.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { MolerusNusselt } from '../../../../src/modules/thermodynamics/utils/molerus-nusselt';
import { VdiM5GasFluidizedNusselt } from '../../../../src/modules/thermodynamics/utils/vdi-m5-gas-fluidized-nusselt';

describe('Fluidized-bed velocity limits', () => {
  const service = new FluidizedBedFilmService(
    new CompoundFluidPropsService(new GasPropertiesService(), new TransportService()),
    new SolidPropertyService(),
  );
  const sic: DimensionlessInputDto = {
    geometry: FlowGeometry.FLUIDIZED_BED,
    fluid: 'air',
    T_fluid_K: 1200,
    dimensions: { a: 0.001 },
    fluidizedBed: { particleCompoundId: 'silicon_carbide', alpha_mf: 0.45 },
  };

  it('returns U_mf and U_t without a flow velocity', () => {
    const limits = new ThermodynamicsFluidizedBedController(service).limits(sic);
    expect(limits.U_mf_m_s).toBeCloseTo(0.6804, 3);
    expect(limits.U_t_m_s).toBeCloseTo(11.926, 2);
  });

  it('returns the limits that the calculation uses', () => {
    const limits = service.limits(sic);
    const { U_mf_m_s, U_t_m_s } = service.resolve({ ...sic, w_m_s: 1.2 });
    expect({ U_mf_m_s, U_t_m_s }).toEqual(limits);
    expect(() => service.resolve({ ...sic, w_m_s: limits.U_mf_m_s })).toThrow(/fixed_bed/);
    expect(() => service.resolve({ ...sic, w_m_s: limits.U_t_m_s })).toThrow(/above_terminal/);
  });

  it('covers a liquid bed', () => {
    const limits = service.limits({
      geometry: FlowGeometry.FLUIDIZED_BED,
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      T_fluid_K: 293.15,
      dimensions: { a: 0.001 },
      fluidizedBed: { particleCompoundId: 'quartz_(SiO2)', alpha_mf: 0.45 },
    });
    expect(limits.U_mf_m_s).toBeGreaterThan(0);
    expect(limits.U_t_m_s).toBeGreaterThan(limits.U_mf_m_s);
  });

  it('refuses a missing velocity in the calculation and a missing diameter in the limits', () => {
    expect(() => service.resolve(sic)).toThrow(/requires w_m_s/);
    expect(() => service.limits({ ...sic, dimensions: {} })).toThrow(/requires dimensions.a/);
  });

  it('refuses a supplied U_mf above U_t', () => {
    const impossible = { ...sic, w_m_s: 1.2, fluidizedBed: { ...sic.fluidizedBed, U_mf_m_s: 50 } };
    expect(() => service.limits(impossible)).toThrow(/Supplied U_mf=50 m\/s must be below/);
    expect(() => service.resolve(impossible)).toThrow(/Supplied U_mf=50 m\/s must be below/);
  });

  it.each([1e-4, 1e-3, 5e-3])('keeps the computed U_mf below U_t for %s m particles', (a) => {
    for (const alpha_mf of [0.4, 0.6, 0.8, 0.95, 0.99]) {
      const limits = service.limits({
        ...sic, dimensions: { a }, fluidizedBed: { ...sic.fluidizedBed, alpha_mf },
      });
      expect(limits.U_mf_m_s).toBeLessThan(limits.U_t_m_s);
    }
  });

  it.each([293.15, 1200])('keeps Molerus within 40 %% of the VDI M5 wall value at %s K', (T_fluid_K) => {
    const bed = service.resolve({
      ...sic, T_fluid_K, w_m_s: 1.5,
      fluidizedBed: { ...sic.fluidizedBed, lambda_p: 20, C_A: 2.8 },
    });
    const ratio = MolerusNusselt.nusselt(bed)! / VdiM5GasFluidizedNusselt.nusselt(bed)!;
    expect(ratio).toBeGreaterThan(0.6);
    expect(ratio).toBeLessThan(1.4);
  });
});
