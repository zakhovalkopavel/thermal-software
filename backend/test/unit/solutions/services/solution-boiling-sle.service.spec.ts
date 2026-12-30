import { RefKey } from '../../../../src/common/thermal/enum/ref-key.enum';
import { PropertyRangeFlag } from '../../../../src/modules/heat-treatment/enums/property-range-flag.enum';
import { WaterSaturationPressureService } from '../../../../src/modules/heat-treatment/services/water-saturation-pressure.service';
import { ZemaitisSolutionActivityService } from '../../../../src/modules/heat-treatment/services/zemaitis-solution-activity.service';
import { SolutionDataStore } from '../../../../src/modules/heat-treatment/utils/solution-data-store';
import { SolutionActivityBoilingService } from '../../../../src/modules/solutions/services/solution-activity-boiling.service';
import { SolutionBoilingSleService } from '../../../../src/modules/solutions/services/solution-boiling-sle.service';
import { SolutionCondeSleService } from '../../../../src/modules/solutions/services/solution-conde-sle.service';
import { AqueousDiagramStore } from '../../../../src/modules/solutions/utils/aqueous-diagram-store';

const ATMOSPHERE_PA = 101325;

describe('SolutionBoilingSleService', () => {
  let sle: SolutionBoilingSleService;

  beforeEach(() => {
    SolutionDataStore.resetCache();
    AqueousDiagramStore.resetCache();
    const water = new WaterSaturationPressureService();
    const zemaitis = new ZemaitisSolutionActivityService();
    sle = new SolutionBoilingSleService(
      new SolutionActivityBoilingService(water, zemaitis),
      new SolutionCondeSleService(water),
    );
  });

  it('keeps LiCl and CaCl2 saturation on Conde, not the CaCl2 diagram', () => {
    const licl = sle.saturation('LiCl', 293.15);
    const cacl2 = sle.saturation('CaCl2', 293.15);
    expect(licl.flag).toBe(PropertyRangeFlag.InRange);
    expect(cacl2.flag).toBe(PropertyRangeFlag.InRange);
    expect(licl.ref).toBe('Conde2014');
    expect(cacl2.ref).toBe('Conde2014');
    expect(cacl2.ref).not.toBe(RefKey.RussianPhaseEquilibriaHandbook);
  });

  it('returns NaCl saturation at boiling near the drawn junction', () => {
    const hit = sle.boilingSaturation('NaCl', ATMOSPHERE_PA);
    expect(hit.flag).toBe(PropertyRangeFlag.InRange);
    expect(hit.value).toBeGreaterThan(0.27);
    expect(hit.value).toBeLessThan(0.29);
  });

  it('returns NaCl diagram boiling and refuses KN3 and unconfirmed salts', () => {
    const nacl = sle.boiling('NaCl', 0.1, ATMOSPHERE_PA);
    expect(nacl.flag).toBe(PropertyRangeFlag.InRange);
    expect(nacl.ref).toBe(RefKey.RussianPhaseEquilibriaHandbook);
    expect(sle.boiling('KN3', 0.1, ATMOSPHERE_PA).flag).toBe(PropertyRangeFlag.Refused);
    expect(sle.boiling('NaOH', 0.1, ATMOSPHERE_PA).flag).toBe(PropertyRangeFlag.Refused);
    expect(sle.saturation('NaOH', 293.15).flag).toBe(PropertyRangeFlag.Refused);
  });

  it('refuses MgCl2 ice-limb freeze-out', () => {
    const freeze = sle.freezeOut('MgCl2', 263.15);
    expect(freeze.flag).toBe(PropertyRangeFlag.Refused);
    expect(freeze.value).toBeNull();
  });

  it('returns Conde freeze-out for LiCl on the ice limb', () => {
    const freeze = sle.freezeOut('LiCl', 263.15);
    expect(freeze.flag).toBe(PropertyRangeFlag.InRange);
    expect(freeze.value).toBeGreaterThan(0);
    expect(freeze.ref).toBe('Conde2014');
  });

  it('returns a NaCl liquid span that contains room temperature', () => {
    const span = sle.liquidSpan('NaCl', 0.1, ATMOSPHERE_PA);
    expect(span.Tmin_K).toEqual(expect.any(Number));
    expect(span.Tmax_K).toEqual(expect.any(Number));
    expect(span.Tmin_K!).toBeLessThan(293.15);
    expect(span.Tmax_K!).toBeGreaterThan(293.15);
    expect(sle.window({
      solute: 'NaCl',
      massFraction: 0.1,
      temperatureK: 293.15,
      pressurePa: ATMOSPHERE_PA,
    }).inside).toBe(true);
  });

  it('keeps off-atmosphere NaCl boiling on the activity root', () => {
    const boiling = sle.boiling('NaCl', 0.1, 200000);
    expect(boiling.flag).toBe(PropertyRangeFlag.InRange);
    expect(boiling.value).toBeGreaterThan(380);
  });
});
