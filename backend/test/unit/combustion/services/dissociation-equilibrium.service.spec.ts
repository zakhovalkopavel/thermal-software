import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { Species } from '../../../../src/modules/thermodynamics/enums';
import { PHYSICAL_CONSTANTS } from '../../../../src/common/thermal/constants';
import { DissociationEquilibriumService } from '../../../../src/modules/combustion/services/dissociation-equilibrium.service';
import { ProductEquilibriumService } from '../../../../src/modules/combustion/services/product-equilibrium.service';
import { COMBUSTION, DISSOCIATION_REACTIONS } from '../../../../src/modules/combustion/constants';
import { DissociationReactionId, GasFlows } from '../../../../src/modules/combustion/types';
import { totalMoles } from '../../../../src/modules/combustion/utils/gas-flows';
import { elementsOfGas } from '../../../../src/modules/combustion/utils/element-balance';

describe('DissociationEquilibriumService', () => {
  const gas = new GasPropertiesService();
  const dissociation = new DissociationEquilibriumService(gas);
  const equilibrium = new ProductEquilibriumService(gas, dissociation);

  const dG = (id: DissociationReactionId, T_K: number): number => {
    let g = 0;
    for (const [sp, v] of Object.entries(DISSOCIATION_REACTIONS.NU[id]) as [Species, number][]) {
      g += v * gas.gibbsEnergy(sp, T_K);
    }
    return g;
  };

  it.each([
    ['rCO2', 1800],
    ['rWGS', 2000],
    ['rOH', 2200],
    ['rH', 2400],
    ['rO', 2500],
  ] as [DissociationReactionId, number][])('Kp of %s at %d K matches exp(−ΔG°/RT)', (id, T) => {
    const expected = Math.exp(-dG(id, T) / (PHYSICAL_CONSTANTS.GAS_CONSTANT_J_MOLK * T));
    expect(dissociation.equilibriumK(id, T) / expected).toBeCloseTo(1, 12);
  });

  const kpResidual = (id: DissociationReactionId, flows: GasFlows, T_K: number, P_Pa: number): number => {
    const nTot = totalMoles(flows);
    let lnQ = 0;
    let deltaN = 0;
    for (const [sp, v] of Object.entries(DISSOCIATION_REACTIONS.NU[id]) as [Species, number][]) {
      lnQ += v * Math.log((flows[sp] ?? 0) / nTot);
      deltaN += v;
    }
    const lnKp = lnQ + deltaN * Math.log(P_Pa / DISSOCIATION_REACTIONS.P_REF_PA);
    return Math.exp(lnKp) / dissociation.equilibriumK(id, T_K);
  };

  it('stoichiometric CO2/H2O/O2/N2 at 2200 K satisfies every active Kp and closes atoms', () => {
    const inlet: GasFlows = {
      [Species.CO2]: 1, [Species.H2O]: 2, [Species.O2]: 0.2, [Species.N2]: 7.52,
    };
    const T = 2200;
    const P = COMBUSTION.ATMOSPHERIC_PRESSURE_PA;
    const out = dissociation.apply(inlet, T, P);
    for (const id of DISSOCIATION_REACTIONS.IDS) {
      expect(kpResidual(id, out, T, P)).toBeCloseTo(1, 3);
    }
    const a = elementsOfGas(inlet).elements;
    const b = elementsOfGas(out).elements;
    expect(b.C).toBeCloseTo(a.C, 12);
    expect(b.H).toBeCloseTo(a.H, 12);
    expect(b.O).toBeCloseTo(a.O, 12);
    expect(out[Species.N2]).toBeCloseTo(inlet[Species.N2]!, 12);
    expect(out[Species.CO]!).toBeGreaterThan(0);
    expect(out[Species.OH]!).toBeGreaterThan(0);
  });

  it.each([50, 298.15, 1500, 2500, 5000, 8000, 12000, 20000])('CH4/air products converge at %d K', (T) => {
    const inlet: GasFlows = { [Species.CO2]: 1, [Species.H2O]: 2, [Species.N2]: 7.52 };
    const out = dissociation.apply(inlet, T);
    const atoms = elementsOfGas(out).elements;
    expect(atoms.C).toBeCloseTo(1, 8);
    expect(atoms.H).toBeCloseTo(4, 8);
    expect(atoms.O).toBeCloseTo(4, 8);
  });

  it.each([50, 298.15, 1500, 2500, 5000, 20000])('CO2 in O2/N2 converges at %d K', (T) => {
    const inlet: GasFlows = { [Species.CO2]: 1, [Species.O2]: 0.05, [Species.N2]: 3.76 };
    const out = dissociation.apply(inlet, T);
    const atoms = elementsOfGas(out).elements;
    expect(atoms.C).toBeCloseTo(1, 9);
    expect(atoms.O).toBeCloseTo(2.1, 9);
  });

  it('rich WGS products at 1000 K still dissociate', () => {
    const inlet: GasFlows = {
      [Species.CO2]: 0.4, [Species.CO]: 0.6, [Species.H2O]: 0.3, [Species.H2]: 0.2, [Species.N2]: 3,
    };
    const out = dissociation.apply(inlet, 1000);
    const atoms = elementsOfGas(out).elements;
    expect(atoms.C).toBeCloseTo(1, 8);
  });

  it('lean charcoal products at 1500 K stay on the complete-combustion split', () => {
    const el = { C: 1, H: 2, O: 4, N: 8, S: 0 };
    const p = equilibrium.solve(el, 1500);
    expect(p.gas[Species.CO2]!).toBeCloseTo(1, 3);
    expect(p.gas[Species.H2O]!).toBeCloseTo(1, 3);
    expect(p.gas[Species.CO] ?? 0).toBeLessThan(1e-3);
    expect(p.gas[Species.H2] ?? 0).toBeLessThan(1e-3);
    expect(p.gas[Species.OH] ?? 0).toBeLessThan(1e-3);
  });
});
