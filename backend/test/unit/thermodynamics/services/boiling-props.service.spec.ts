import { BoilingPropsService } from '../../../../src/modules/thermodynamics/services/boiling-props.service';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';

describe('BoilingPropsService', () => {
  const props = new BoilingPropsService(
    new CompoundFluidPropsService(new GasPropertiesService(), new TransportService()),
  );
  const P_Pa = 101325;

  it('gives steam properties for the film', () => {
    const steam = props.vapour('water', 500, P_Pa);
    expect(steam?.rho_kg_m3).toBeCloseTo(0.44, 2);
    expect(steam?.lambda_W_mK).toBeGreaterThan(0.03);
    expect(steam?.lambda_W_mK).toBeLessThan(0.04);
  });

  it('gives water properties and expansion for the bath', () => {
    const water = props.bath('water', 333.15, P_Pa);
    expect(water?.rho_kg_m3).toBeCloseTo(983, -1);
    expect(water?.beta_1_K).toBeGreaterThan(4.5e-4);
    expect(water?.beta_1_K).toBeLessThan(6e-4);
  });

  it('fills an organic liquid', () => {
    expect(props.vapour('acetone', 380, P_Pa)).toBeDefined();
  });

  it('returns nothing for an unknown compound', () => {
    expect(props.vapour('no-such-compound', 400, P_Pa)).toBeUndefined();
    expect(props.bath('no-such-compound', 300, P_Pa)).toBeUndefined();
  });
});
