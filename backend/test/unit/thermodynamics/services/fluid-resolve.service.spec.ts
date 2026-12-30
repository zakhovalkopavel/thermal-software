import { BadRequestException } from '@nestjs/common';
import { FluidResolveService } from '../../../../src/modules/thermodynamics/services/fluid-resolve.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { Species } from '../../../../src/modules/thermodynamics/enums/species.enum';
import { STANDARD_CONDITIONS } from '../../../../src/common/thermal/constants/standard-conditions.constants';

describe('FluidResolveService', () => {
  let service: FluidResolveService;

  beforeEach(() => {
    const gasProps = new GasPropertiesService();
    const transport = new TransportService();
    service = new FluidResolveService(
      gasProps,
      transport,
      new CompoundFluidPropsService(gasProps, transport),
    );
  });

  it('scalars returns transport numbers without validity fields', () => {
    const tiny = service.scalars({ fluid: 'air', T_fluid_K: 300 });
    expect(tiny).not.toBeNull();
    expect(tiny!.rho_kg_m3).toBeGreaterThan(1);
    expect(tiny).not.toHaveProperty('validity');
    expect(tiny).not.toHaveProperty('mixtureValidity');
  });

  it('rich keeps the same scalars and adds validity', () => {
    const input = { fluid: 'N2' as const, T_fluid_K: 300, P_Pa: STANDARD_CONDITIONS.PRESSURE_PA };
    const tiny = service.scalars(input)!;
    const rich = service.rich(input)!;
    expect(rich.rho_kg_m3).toBeCloseTo(tiny.rho_kg_m3, 10);
    expect(rich.mu_Pa_s).toBeCloseTo(tiny.mu_Pa_s, 10);
    expect(rich.Cp_J_kgK).toBeCloseTo(tiny.Cp_J_kgK, 8);
    expect(rich.lambda).toBeCloseTo(tiny.lambda, 8);
    expect(rich.validity).toBeDefined();
  });

  it('mixture tiny and rich paths agree on transport scalars', () => {
    const input = {
      fluid: 'gas_mix' as const,
      T_fluid_K: 800,
      composition: { [Species.N2]: 0.79, [Species.O2]: 0.21 },
    };
    const tiny = service.scalars(input)!;
    const rich = service.rich(input)!;
    expect(tiny.rho_kg_m3).toBeCloseTo(rich.rho_kg_m3, 10);
    expect(tiny.mu_Pa_s).toBeCloseTo(rich.mu_Pa_s, 10);
    expect(tiny.Cp_J_kgK).toBeCloseTo(rich.Cp_J_kgK, 8);
    expect(tiny.lambda).toBeCloseTo(rich.lambda, 8);
    expect(rich.mixtureValidity).toBeDefined();
  });

  it('resolves liquid water scalars and rich validity', () => {
    const input = {
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      T_fluid_K: 298.15,
    };
    const tiny = service.scalars(input)!;
    const rich = service.rich(input)!;
    expect(tiny.rho_kg_m3).toBeGreaterThan(990);
    expect(tiny).not.toHaveProperty('validity');
    expect(rich.validity).toBeDefined();
  });

  it('returns null when T is missing or the fluid is unknown', () => {
    expect(service.scalars({ fluid: 'air' })).toBeNull();
    expect(service.rich({ fluid: 'unobtainium', T_fluid_K: 300 })).toBeNull();
    expect(service.scalars({ compoundId: 'not-a-compound', T_fluid_K: 300 })).toBeNull();
  });

  it('refuses liquid water outside the liquid window', () => {
    expect(() =>
      service.scalars({
        compoundId: 'water',
        phase: FluidPhase.Liquid,
        T_fluid_K: 250,
      }),
    ).toThrow(BadRequestException);
    expect(() =>
      service.scalars({
        compoundId: 'water',
        phase: FluidPhase.Liquid,
        T_fluid_K: 400,
      }),
    ).toThrow(/not liquid/);
  });

  it('rejects liquid gas_mix', () => {
    expect(
      service.scalars({
        fluid: 'gas_mix',
        phase: FluidPhase.Liquid,
        T_fluid_K: 300,
        composition: { [Species.N2]: 1 },
      }),
    ).toBeNull();
  });
});
