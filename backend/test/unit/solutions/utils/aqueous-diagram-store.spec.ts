import { AqueousCurve } from '../../../../src/modules/solutions/utils/aqueous-curve';
import { AqueousDiagramStore } from '../../../../src/modules/solutions/utils/aqueous-diagram-store';
import { AqueousFreezingPath } from '../../../../src/modules/solutions/utils/aqueous-freezing-path';
import { AqueousSle } from '../../../../src/modules/solutions/utils/aqueous-sle';

describe('Aqueous diagram evaluation', () => {
  beforeEach(() => {
    AqueousDiagramStore.resetCache();
  });

  it('loads only confirmed systems and lists calculation-ready salts', () => {
    expect(AqueousDiagramStore.load('NaCl')?.system).toBe('NaCl-H2O');
    expect(AqueousDiagramStore.listReadyFormulas()).toEqual(
      expect.arrayContaining(['NaCl', 'KCl', 'KN3', 'CaCl2']),
    );
    expect(AqueousDiagramStore.load('NaOH')).toBeUndefined();
  });

  it('evaluates NaCl boiling near 100 °C on the axis and at mid-span', () => {
    const axis = AqueousSle.boilingK('NaCl', 0);
    const mid = AqueousSle.boilingK('NaCl', 0.1);
    expect(axis).toBeGreaterThan(372);
    expect(axis).toBeLessThan(375);
    expect(mid).toBeGreaterThan(axis!);
    expect(AqueousSle.boilingK('NaCl', 0.4)).toBeUndefined();
  });

  it('returns NaCl salt solubility and ice-limb freeze-out', () => {
    const sat = AqueousSle.saturation('NaCl', 293.15);
    const freeze = AqueousSle.freezeOut('NaCl', 263.15);
    expect(sat).toBeGreaterThan(0.25);
    expect(sat).toBeLessThan(0.29);
    expect(freeze).toBeGreaterThan(0.05);
    expect(freeze).toBeLessThan(0.25);
    expect(AqueousSle.saturation('NaCl', 250)).toBeUndefined();
  });

  it('keeps MgCl2 salt spans that start at a stored invariant', () => {
    const system = AqueousDiagramStore.load('MgCl2');
    expect(system).toBeDefined();
    expect(AqueousFreezingPath.usableSaltBranches(system!).length).toBeGreaterThan(0);
    expect(AqueousFreezingPath.eutecticTemperatureC(system!)).toBeDefined();
    expect(AqueousSle.saturation('MgCl2', 293.15)).toBeGreaterThan(0.3);
  });

  it('refuses KN3 boiling and MgCl2 ice-limb evaluation', () => {
    expect(AqueousSle.boilingReady('KN3')).toBe(false);
    expect(AqueousSle.boilingK('KN3', 0.1)).toBeUndefined();
    const mg = AqueousDiagramStore.load('MgCl2');
    expect(mg).toBeDefined();
    expect(AqueousFreezingPath.iceReady(mg!)).toBe(false);
    expect(AqueousSle.freezeOut('MgCl2', 263.15)).toBeUndefined();
  });

  it('keeps MgCl2 inside the window at 10 wt% and 25 °C', () => {
    expect(AqueousSle.window('MgCl2', 0.1, 298.15)).toEqual({ inside: true });
  });

  it('refuses the MgCl2 window on the ice side when the ice limb is unreadied', () => {
    const window = AqueousSle.window('MgCl2', 0.1, 263.15);
    expect(window.inside).toBe(false);
    expect(window.reason).toBe(
      'MgCl2 ice-limb evaluation is refused until the confirmed file is repaired',
    );
  });

  it('treats a KBr solid limb that starts on the water axis as ice-equivalent', () => {
    const system = AqueousDiagramStore.load('KBr');
    expect(system).toBeDefined();
    const ice = AqueousFreezingPath.iceBranch(system!);
    expect(ice?.phase).toBe('solid');
    expect(AqueousFreezingPath.iceReady(system!)).toBe(true);
    expect(AqueousSle.freezeOut('KBr', 268.15)).toBeGreaterThan(0);
  });

  it('inverts an explicit wt fit on the NaCl ice limb', () => {
    const ice = AqueousFreezingPath.iceBranch(AqueousDiagramStore.load('NaCl')!);
    const temperatureC = AqueousCurve.temperatureAtWt(ice!, 10);
    expect(temperatureC).toBeLessThan(0);
    const wt = AqueousCurve.wtAtTemperature(ice!, temperatureC!);
    expect(wt).toBeCloseTo(10, 3);
  });
});
