import { MetalThermalService } from '../../../../src/modules/metals/services/metal-thermal.service';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { LeidenfrostPropsService } from '../../../../src/modules/thermodynamics/services/leidenfrost-props.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';

describe('LeidenfrostPropsService copper-alloy walls', () => {
  const props = new LeidenfrostPropsService(
    new CompoundFluidPropsService(new GasPropertiesService(), new TransportService()),
    new MetalThermalService(),
  );

  it('resolves cartridge brass from Incropera Table A.1', () => {
    const wall = props.wall({
      wallCompoundId: 'cartridge_brass', T_surface_K: 300, T_fluid_K: 293.15, P_Pa: 101325,
    });
    expect(wall?.lambda_W_mK).toBe(110);
    expect(wall?.rho_kg_m3).toBe(8530);
    expect(wall?.cp_J_kgK).toBe(380);
  });

  it('still resolves copper from compound-data', () => {
    const wall = props.wall({
      wallCompoundId: 'copper', T_surface_K: 300, T_fluid_K: 293.15, P_Pa: 101325,
    });
    expect(wall?.lambda_W_mK).toBeGreaterThan(300);
    expect(wall?.rho_kg_m3).toBeGreaterThan(8000);
  });
});
