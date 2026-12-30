import { WaterLiquidTransportService } from '../../../../src/modules/heat-treatment/services/water-liquid-transport.service';
import { WaterSaturationPressureService } from '../../../../src/modules/heat-treatment/services/water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from '../../../../src/modules/heat-treatment/services/zemaitis-solution-activity.service';
import { SolutionSinglePropertyService } from '../../../../src/modules/heat-treatment/services/solution-single-property.service';
import { SolutionDataStore } from '../../../../src/modules/heat-treatment/utils/solution-data-store';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { SolutionActivityBoilingService } from '../../../../src/modules/solutions/services/solution-activity-boiling.service';
import { SolutionBoilingSleService } from '../../../../src/modules/solutions/services/solution-boiling-sle.service';
import { SolutionCondeSleService } from '../../../../src/modules/solutions/services/solution-conde-sle.service';
import { SolutionElectrolyteBoilingService } from '../../../../src/modules/solutions/services/solution-electrolyte-boiling.service';
import { AqueousDiagramStore } from '../../../../src/modules/solutions/utils/aqueous-diagram-store';

function buildElectrolyte(): SolutionElectrolyteBoilingService {
  SolutionDataStore.resetCache();
  AqueousDiagramStore.resetCache();
  const water = new WaterSaturationPressureService();
  const zemaitis = new ZemaitisSolutionActivityService();
  const single = new SolutionSinglePropertyService(
    water,
    new WaterLiquidTransportService(),
    zemaitis,
  );
  const sle = new SolutionBoilingSleService(
    new SolutionActivityBoilingService(water, zemaitis),
    new SolutionCondeSleService(water),
  );
  return new SolutionElectrolyteBoilingService(
    single,
    sle,
    new CompoundFluidPropsService(new GasPropertiesService(), new TransportService()),
  );
}

describe('SolutionElectrolyteBoilingService', () => {
  it('returns Jamialahmadi α for dilute NaCl inside Table 1', () => {
    const result = buildElectrolyte().evaluate('NaCl', 0.02, 101325, 390);
    expect(result?.correlation).toBe('jamialahmadi_2004');
    expect(result?.alpha_W_m2K).toBeGreaterThan(0);
  });

  it('returns null when the wall is not above saturation', () => {
    expect(buildElectrolyte().evaluate('NaCl', 0.02, 101325, 300)).toBeNull();
  });

  it('returns null for a salt without Table 2 coefficients', () => {
    expect(buildElectrolyte().evaluate('KCl', 0.02, 101325, 390)).toBeNull();
  });

  it('refuses a concentration outside Table 1', () => {
    const result = buildElectrolyte().evaluate('NaCl', 0.12, 101325, 390);
    expect(result?.alpha_W_m2K).toBeNull();
    expect(result?.message).toContain('Table 1 concentration window');
  });

  it('refuses a superheat whose implied heat flux leaves Table 1', () => {
    const result = buildElectrolyte().evaluate('NaCl', 0.02, 101325, 400);
    expect(result?.alpha_W_m2K).toBeNull();
    expect(result?.message).toContain('Table 1 heat-flux window');
  });
});
