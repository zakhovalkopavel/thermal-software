import { BoilingPropsService } from '../../../../src/modules/thermodynamics/services/boiling-props.service';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { HtcDataService } from '../../../../src/modules/thermodynamics/services/htc-data.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { DhirPurohitFilm } from '../../../../src/modules/thermodynamics/utils/dhir-purohit-film';

/** `DhirPurohit1978` Table 1, p. 59: spheres in still water at 1 atm. */
describe('DhirPurohitFilm', () => {
  const props = new BoilingPropsService(
    new CompoundFluidPropsService(new GasPropertiesService(), new TransportService()),
  );
  const T_SAT_K = 373.12;
  const P_Pa = 101325;
  const flux = (deltaT_K: number, deltaT_sub_K: number, length_m: number): number =>
    DhirPurohitFilm.flux({
      deltaT_K,
      deltaT_sub_K,
      T_sat_K: T_SAT_K,
      length_m,
      rho_l_kg_m3: 958,
      h_fg_J_kg: 2.257e6,
      vapour: props.vapour('water', T_SAT_K + deltaT_K / 2, P_Pa)!,
      bath: props.bath('water', T_SAT_K - deltaT_sub_K / 2, P_Pa),
    });

  const rows = new HtcDataService().fluid('water').sets
    .filter((set) => set.origin.table === 'dhirPurohit1978/printed#table1')
    .flatMap((set) => set.points.map((point) => ({
      set: set.id,
      measured: point.heatFlux_W_m2!,
      calculated: flux(point.wallSuperheatK!, point.bulkSubcoolingK!, set.conditions.diameterM!),
    })));

  it('reproduces every measured flux of Table 1 within 15 %', () => {
    expect(rows).toHaveLength(17);
    for (const row of rows) {
      expect(Math.abs(row.calculated / row.measured - 1)).toBeLessThan(0.15);
    }
  });

  it('grows with superheat and with subcooling', () => {
    expect(flux(400, 0, 0.019)).toBeGreaterThan(flux(200, 0, 0.019));
    expect(flux(400, 40, 0.019)).toBeGreaterThan(flux(400, 0, 0.019));
  });
});
