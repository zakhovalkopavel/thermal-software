import { SOLUTION_REGISTRY } from '../../../../src/modules/heat-treatment/data/solution-registry.data';
import { SolutionAnionClass } from '../../../../src/modules/heat-treatment/enums/solution-anion-class.enum';
import { SolutionCation } from '../../../../src/modules/heat-treatment/enums/solution-cation.enum';
import { SolutionSoluteId } from '../../../../src/modules/heat-treatment/enums/solution-solute-id.enum';
import { SolutionRegistry } from '../../../../src/modules/heat-treatment/utils/solution-registry';

describe('SolutionRegistry', () => {
  it('uses metal/cation-first members with conventional formula values', () => {
    expect(SolutionSoluteId.NaNO3).toBe('NaNO3');
    expect(SolutionSoluteId.MgCl2).toBe('MgCl2');
    expect(SolutionSoluteId.MgN2O4).toBe('Mg(NO2)2');
    expect(SolutionSoluteId.CaN2O6).toBe('Ca(NO3)2');
    expect(SolutionSoluteId.NaOH).toBe('NaOH');
    expect(SolutionSoluteId.Na2CO3).toBe('Na2CO3');
  });

  it('registers 15 solutes keyed by conventional formula', () => {
    expect(SolutionRegistry.ids()).toHaveLength(15);
    expect(SOLUTION_REGISTRY[SolutionSoluteId.MgN2O4].id).toBe('Mg(NO2)2');
    expect(SolutionRegistry.has('NaNO3')).toBe(true);
    expect(SolutionRegistry.has('NNaO3')).toBe(false);
  });

  it('covers chlorides, nitrates and nitrites of Na, K, Ca, Mg', () => {
    expect(SolutionRegistry.byAnionClass(SolutionAnionClass.Chloride).map((e) => e.id)).toEqual([
      SolutionSoluteId.NaCl,
      SolutionSoluteId.KCl,
      SolutionSoluteId.CaCl2,
      SolutionSoluteId.MgCl2,
    ]);
    expect(SolutionRegistry.byAnionClass(SolutionAnionClass.Nitrate)).toHaveLength(4);
    expect(SolutionRegistry.byAnionClass(SolutionAnionClass.Nitrite)).toHaveLength(4);
  });

  it('covers carbonates of Na and K, and NaOH only among hydroxides', () => {
    expect(SolutionRegistry.byAnionClass(SolutionAnionClass.Carbonate).map((e) => e.id)).toEqual([
      SolutionSoluteId.Na2CO3,
      SolutionSoluteId.K2CO3,
    ]);
    expect(SolutionRegistry.byAnionClass(SolutionAnionClass.Hydroxide).map((e) => e.id)).toEqual([
      SolutionSoluteId.NaOH,
    ]);
  });

  it('does not include LiCl', () => {
    expect(SolutionRegistry.has('LiCl')).toBe(false);
  });

  it('filters by cation', () => {
    const na = SolutionRegistry.byCation(SolutionCation.Na).map((e) => e.id);
    expect(na).toEqual(
      expect.arrayContaining([
        SolutionSoluteId.NaCl,
        SolutionSoluteId.NaNO3,
        SolutionSoluteId.NaNO2,
        SolutionSoluteId.Na2CO3,
        SolutionSoluteId.NaOH,
      ]),
    );
  });
});
