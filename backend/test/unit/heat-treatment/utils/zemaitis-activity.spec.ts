import { BromleyActivity } from '../../../../src/modules/heat-treatment/utils/bromley-activity';
import { ChenActivity } from '../../../../src/modules/heat-treatment/utils/chen-activity';
import { ElectrolyteSalt } from '../../../../src/modules/heat-treatment/utils/electrolyte-salt';
import { MeissnerActivity } from '../../../../src/modules/heat-treatment/utils/meissner-activity';
import { PitzerActivity } from '../../../../src/modules/heat-treatment/utils/pitzer-activity';
import { SolutionDataStore } from '../../../../src/modules/heat-treatment/utils/solution-data-store';
import { ZemaitisWaterActivity } from '../../../../src/modules/heat-treatment/utils/zemaitis-water-activity';

const NACL_1_1 = ElectrolyteSalt.fromChargeType('1-1')!;
/** Accepted A_φ(water, 25 °C) for Pitzer checks. */
const A_PHI_25 = 0.3915;

beforeEach(() => {
  SolutionDataStore.resetCache();
});

describe('ElectrolyteSalt', () => {
  it('parses charge types and ionic strength', () => {
    expect(ElectrolyteSalt.fromChargeType('2-1')).toEqual({
      zPlus: 2,
      zMinus: 1,
      nuPlus: 1,
      nuMinus: 2,
    });
    expect(ElectrolyteSalt.ionicStrength(1, NACL_1_1)).toBe(1);
    expect(ElectrolyteSalt.ionicStrength(1, ElectrolyteSalt.fromChargeType('2-1')!)).toBe(3);
  });
});

describe('BromleyActivity', () => {
  const coeffs = { B: 0.0574, sigma: 0.002 };

  it('matches NaCl γ± near 0.657 at I = 1 mol/kg and 25 °C', () => {
    const gamma = BromleyActivity.meanActivityCoefficient(1, coeffs, NACL_1_1, 25);
    expect(gamma).toBeDefined();
    expect(gamma!).toBeCloseTo(0.657, 2);
  });

  it('returns a water activity below 1 from the osmotic coefficient', () => {
    const aw = BromleyActivity.waterActivity(1, coeffs, NACL_1_1, 25);
    expect(aw).toBeDefined();
    expect(aw!).toBeLessThan(1);
    expect(aw!).toBeGreaterThan(0.9);
  });

  it('loads the stored NaCl bromleyB row', () => {
    const gamma = BromleyActivity.meanActivityForSolute('NaCl', 1, 25);
    expect(gamma).toBeDefined();
    expect(gamma!).toBeCloseTo(0.657, 2);
  });

  it('refuses when molality exceeds the stored ionic-strength limit', () => {
    expect(BromleyActivity.meanActivityForSolute('NaCl', 7, 25)).toBeUndefined();
  });
});

describe('MeissnerActivity', () => {
  it('builds Γ° and γ± from q at 25 °C', () => {
    const gammaReduced = MeissnerActivity.reducedActivity(1, 2.23);
    expect(gammaReduced).toBeDefined();
    const gamma = MeissnerActivity.meanActivityCoefficient(
      1,
      { q: 2.23 },
      NACL_1_1,
      25,
    );
    expect(gamma).toBeDefined();
    expect(gamma!).toBeCloseTo(gammaReduced!, 12);
    expect(gamma!).toBeCloseTo(0.66, 1);
  });

  it('refuses NaCl while the q row has no molality bound', () => {
    const row = SolutionDataStore.correlation('NaCl', 'meissnerQ');
    expect(row?.validRange.concentrationMax).toBe(0);
    expect(MeissnerActivity.meanActivityForSolute('NaCl', 1, 25)).toBeUndefined();
  });

  it('shifts reduced activity with (4.94)', () => {
    const at25 = MeissnerActivity.reducedActivity(1, 2.23)!;
    const at40 = MeissnerActivity.shiftReducedActivity(at25, 1, 40);
    expect(at40).toBeDefined();
    expect(at40!).not.toBeCloseTo(at25, 5);
  });
});

describe('PitzerActivity', () => {
  const coeffs = { beta0: 0.0765, beta1: 0.2664, cPhi: 0.00127, sigma: 0.001 };

  it('matches NaCl γ± near 0.657 at m = 1 and 25 °C', () => {
    const gamma = PitzerActivity.meanActivityCoefficient(
      1,
      coeffs,
      NACL_1_1,
      A_PHI_25,
      '1-1',
    );
    expect(gamma).toBeDefined();
    expect(gamma!).toBeCloseTo(0.657, 2);
  });

  it('builds water activity from the 1–1 osmotic coefficient', () => {
    const aw = PitzerActivity.waterActivity(1, coeffs, NACL_1_1, A_PHI_25, '1-1');
    expect(aw).toBeDefined();
    expect(aw!).toBeLessThan(1);
    expect(aw!).toBeGreaterThan(0.9);
  });

  it('refuses osmotic coefficient for a 2–1 salt until the scale check is done', () => {
    const stoich = ElectrolyteSalt.fromChargeType('2-1')!;
    expect(
      PitzerActivity.osmoticCoefficient(1, coeffs, stoich, A_PHI_25, '2-1'),
    ).toBeUndefined();
  });

  it('loads NaCl pitzerBeta and applies Appendix 4.5 slopes', () => {
    const at25 = PitzerActivity.meanActivityForSolute('NaCl', 1, A_PHI_25, 298.15);
    const at308 = PitzerActivity.meanActivityForSolute('NaCl', 1, A_PHI_25, 308.15);
    expect(at25).toBeDefined();
    expect(at308).toBeDefined();
    expect(at25!).toBeCloseTo(0.657, 2);
    expect(at308!).not.toBeCloseTo(at25!, 5);
  });
});

describe('ChenActivity', () => {
  const coeffs = { tauMca: 8.885, tauCam: -4.549, sigma: 0.018 };

  it('evaluates A_φ(298.15 K) near the usual water value', () => {
    const aPhi = ChenActivity.aPhi(298.15);
    expect(aPhi).toBeDefined();
    expect(aPhi!).toBeCloseTo(0.39, 1);
  });

  it('returns a finite NaCl γ± at m = 1', () => {
    const gamma = ChenActivity.meanActivityCoefficient(1, coeffs, NACL_1_1, 298.15);
    expect(gamma).toBeDefined();
    expect(gamma!).toBeGreaterThan(0.4);
    expect(gamma!).toBeLessThan(1.0);
  });

  it('loads the stored NaCl chenTau row', () => {
    const gamma = ChenActivity.meanActivityForSolute('NaCl', 1, 298.15);
    expect(gamma).toBeDefined();
    expect(gamma!).toBeGreaterThan(0.4);
  });
});

describe('ZemaitisWaterActivity', () => {
  it('recovers a_w from φ via (2.30)', () => {
    const aw = ZemaitisWaterActivity.fromOsmotic(0.936, 1, 2, 18.02);
    expect(aw).toBeDefined();
    expect(aw!).toBeCloseTo(Math.exp(-(18.02 * 2 * 1 / 1000) * 0.936), 12);
  });
});
