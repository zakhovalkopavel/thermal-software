import { BadRequestException } from '@nestjs/common';
import { ChfGeometry } from '../../../../src/modules/thermodynamics/enums/chf-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { ChfFilmService } from '../../../../src/modules/thermodynamics/services/chf-film.service';
import { ChfService } from '../../../../src/modules/thermodynamics/services/chf.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { CHF } from '../../../../src/modules/thermodynamics/constants/chf.constants';

describe('ChfFilmService', () => {
  const film = new ChfFilmService(
    new CompoundFluidPropsService(new GasPropertiesService(), new TransportService()),
  );
  const chf = new ChfService(film);

  it('auto-fills water saturation properties', () => {
    const props = film.resolve({
      geometry: ChfGeometry.LargePlate,
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      T_sat_K: 373.15,
      P_Pa: 101325,
    });
    expect(props.rho_l).toBeGreaterThan(props.rho_v);
    expect(props.h_fg).toBeGreaterThan(1e6);
    expect(props.sigma).toBeGreaterThan(0);
  });

  it('auto-fills ethanol saturation properties', () => {
    const props = film.resolve({
      geometry: ChfGeometry.LargePlate,
      compoundId: 'ethanol',
      phase: FluidPhase.Liquid,
      T_sat_K: 351.4,
      P_Pa: 101325,
    });
    expect(props.rho_l).toBeGreaterThan(props.rho_v);
    expect(props.h_fg).toBeGreaterThan(0);
    expect(props.sigma).toBeGreaterThan(0);
    expect(props.mu_l).toBeGreaterThan(0);
    expect(props.Cp_l).toBeGreaterThan(0);
  });

  it('computes plate CHF for ethanol', () => {
    const result = chf.evaluate({
      geometry: ChfGeometry.LargePlate,
      compoundId: 'ethanol',
      phase: FluidPhase.Liquid,
      T_sat_K: 351.4,
      P_Pa: 101325,
    });
    expect(result.K).toBe(CHF.lienhardPlateK);
    expect(result.q_crit_sat_W_m2).toBeGreaterThan(0);
    expect(result.q_min_W_m2).toBeGreaterThan(0);
  });

  it('refuses a liquid that cannot be resolved', () => {
    expect(() => film.resolve({
      geometry: ChfGeometry.LargePlate,
      compoundId: 'not-a-liquid',
      phase: FluidPhase.Liquid,
      T_sat_K: 300,
      P_Pa: 101325,
    })).toThrow(BadRequestException);
  });
});
