import { NotFoundException } from '@nestjs/common';
import { CompoundPhasePropertiesService } from '../../../../src/modules/compounds/services/compound-phase-properties.service';
import { CompoundPhase } from '../../../../src/modules/compounds/enums/compound-phase.enum';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';

const ATM = 101325;

describe('CompoundPhasePropertiesService', () => {
  const service = new CompoundPhasePropertiesService(
    new CompoundFluidPropsService(new GasPropertiesService(), new TransportService()),
  );
  const rowOf = (id: string, phase: CompoundPhase, T_K: number) =>
    service.properties(id, { phase, temperatures_K: [T_K], P_Pa: ATM }).rows[0];

  it('returns the solid Cp of aniline and nothing that belongs to its liquid or gas', () => {
    const row = rowOf('aniline', CompoundPhase.Solid, 200);
    expect(row.Cp_J_kgK).toBeCloseTo(1056, 0);
    for (const key of ['rho_kg_m3', 'mu_Pa_s', 'nu_m2s', 'Pr', 'gamma', 'sigma_N_m', 'vaporPressure_Pa']) {
      expect(row).not.toHaveProperty(key);
    }
    expect(row).not.toHaveProperty('H_J_mol');
  });

  it('returns every published liquid property of aniline', () => {
    const row = rowOf('aniline', CompoundPhase.Liquid, 300);
    expect(row.rho_kg_m3).toBeGreaterThan(1000);
    expect(row.rho_kg_m3).toBeLessThan(1030);
    expect(row.sigma_N_m).toBeGreaterThan(0.03);
    expect(row.sigma_N_m).toBeLessThan(0.05);
    expect(row.enthalpyVaporization_J_mol).toBeGreaterThan(40000);
    expect(row.vaporPressure_Pa).toBeGreaterThan(10);
    expect(row.vaporPressure_Pa).toBeLessThan(500);
    expect(row.Pr).toBeCloseTo((row.mu_Pa_s! * row.Cp_J_kgK!) / row.lambda_WmK!, 6);
    expect(row).not.toHaveProperty('gamma');
  });

  it('returns gas ratios for a gas and no liquid-only property', () => {
    const row = rowOf('nitrogen', CompoundPhase.Gas, 300);
    expect(row.gamma).toBeCloseTo(1.4, 1);
    expect(row.rho_kg_m3).toBeCloseTo(1.138, 1);
    expect(row.H_J_mol).toBeDefined();
    expect(row).not.toHaveProperty('sigma_N_m');
  });

  it('leaves a row empty outside the temperature window of the state', () => {
    expect(rowOf('aniline', CompoundPhase.Solid, 300)).toEqual({ T_K: 300 });
    expect(rowOf('aniline', CompoundPhase.Liquid, 200)).toEqual({ T_K: 200 });
    expect(rowOf('aniline', CompoundPhase.Gas, 300)).toEqual({ T_K: 300 });
  });

  it('omits a value outside the range of its correlation instead of clamping it', () => {
    expect(rowOf('aniline', CompoundPhase.Gas, 1900)).not.toHaveProperty('lambda_WmK');
  });

  it('keeps the other gas properties when no density model covers the state', () => {
    const row = rowOf('nitramide', CompoundPhase.Gas, 300);
    expect(row.Cp_J_kgK).toBeGreaterThan(500);
    expect(row).not.toHaveProperty('rho_kg_m3');
    expect(row).not.toHaveProperty('nu_m2s');
  });

  it('uses the own correlations of a gas whose CoolProp model is not implemented', () => {
    const row = rowOf('methanol', CompoundPhase.Gas, 400);
    expect(row.lambda_WmK).toBeGreaterThan(0.02);
    expect(row.lambda_WmK).toBeLessThan(0.04);
    expect(row.rho_kg_m3).toBeCloseTo(0.98, 1);
  });

  it('calculates the diffusivity of a solid from its room-temperature density', () => {
    const { solid } = service.constants('potassium_chloride');
    const row = rowOf('potassium_chloride', CompoundPhase.Solid, 300);
    expect(row.a_m2s).toBeCloseTo(
      row.lambda_WmK! / (solid.density298_kg_m3! * row.Cp_J_kgK!), 12,
    );
    expect(row).not.toHaveProperty('rho_kg_m3');
  });

  it('keeps standard values under the state they were published for', () => {
    const { common, gas, solid } = service.constants('aniline');
    expect(common.meltingPoint_K).toBeCloseTo(267, 0);
    expect(gas.enthalpyFormation298_J_mol).toBe(87500);
    expect(solid).not.toHaveProperty('enthalpyFormation298_J_mol');
    expect(solid).not.toHaveProperty('density298_kg_m3');
  });

  it('rejects an unknown compound', () => {
    expect(() => service.constants('no_such_compound')).toThrow(NotFoundException);
  });
});
