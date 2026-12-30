import { sphereNu } from '../../../../src/modules/thermodynamics/utils/nu-formulas/sphere.nu';
import { pipeDuctNu } from '../../../../src/modules/thermodynamics/utils/nu-formulas/pipe-duct.nu';
import { naturalConvectionNu } from '../../../../src/modules/thermodynamics/utils/nu-formulas/natural-convection.nu';
import { VdiG1Transitional } from '../../../../src/modules/thermodynamics/utils/vdi-g1-transitional';
import { VdiG3Coil } from '../../../../src/modules/thermodynamics/utils/vdi-g3-coil';
import { VdiG9PackedBed } from '../../../../src/modules/thermodynamics/utils/vdi-g9-packed-bed';
import { VdiG10Jet } from '../../../../src/modules/thermodynamics/utils/vdi-g10-jet';
import { WhitakerFlatPlate } from '../../../../src/modules/thermodynamics/utils/whitaker-flat-plate';
import { WhitakerTubeBank } from '../../../../src/modules/thermodynamics/utils/whitaker-tube-bank';
import { WhitakerPackedBed } from '../../../../src/modules/thermodynamics/utils/whitaker-packed-bed';
import { ZukauskasNusselt } from '../../../../src/modules/thermodynamics/utils/zukauskas-nusselt';
import { ChurchillPipeFriction } from '../../../../src/modules/thermodynamics/utils/churchill-pipe-friction';
import { RaithbyCharacteristicLength } from '../../../../src/modules/thermodynamics/utils/raithby-characteristic-length';
import { TubeBankFlow } from '../../../../src/modules/thermodynamics/utils/tube-bank-flow';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { HAUSEN_ENTRY } from '../../../../src/modules/thermodynamics/constants/hausen-entry.constants';
import { GNIELINSKI_PIPE } from '../../../../src/modules/thermodynamics/constants/gnielinski-pipe.constants';
import { WHITAKER } from '../../../../src/modules/thermodynamics/constants/whitaker.constants';
import { CONDENSATION } from '../../../../src/modules/thermodynamics/constants/condensation.constants';
import { MCADAMS_HOT_DOWN } from '../../../../src/modules/thermodynamics/constants/mcadams-hot-down.constants';

describe('HTC code-gap formulas', () => {
  it('uses Ranz–Marshall 0.6', () => {
    const re = 100;
    const pr = 0.7;
    expect(sphereNu.ranzMarshall(re, pr)).toBeCloseTo(
      2 + 0.6 * Math.sqrt(re) * Math.pow(pr, 1 / 3),
      10,
    );
  });

  it('uses Hausen 0.0668 / 0.04 on the mills key', () => {
    const re = 1000;
    const pr = 0.7;
    const d = 0.02;
    const l = 1;
    const gz = re * pr * d / l;
    const expected = HAUSEN_ENTRY.FULLY_DEVELOPED_NU
      + (HAUSEN_ENTRY.GRAETZ_NUMERATOR * gz)
        / (1 + HAUSEN_ENTRY.GRAETZ_DENOMINATOR * Math.pow(gz, 2 / 3));
    expect(pipeDuctNu.mills(re, pr, d, l)).toBeCloseTo(expected, 10);
  });

  it('uses McAdams hot-down 0.52 Ra^0.2', () => {
    const ra = 1e6;
    expect(naturalConvectionNu.mcAdamsHotDown(ra)).toBeCloseTo(
      MCADAMS_HOT_DOWN.PREFACTOR * Math.pow(ra, MCADAMS_HOT_DOWN.RAYLEIGH_EXPONENT),
      10,
    );
  });

  it('uses Gnielinski friction 0.790', () => {
    const re = 1e4;
    const f = Math.pow(GNIELINSKI_PIPE.FRICTION_LN_PREFACTOR * Math.log(re) - 1.64, -2);
    const pr = 0.7;
    const expected = (f / 8) * (re - 1000) * pr
      / (1 + 12.7 * Math.sqrt(f / 8) * (Math.pow(pr, 2 / 3) - 1));
    expect(pipeDuctNu.gnielinski(re, pr)).toBeCloseTo(expected, 10);
  });

  it('evaluates VDI G1 interpolation between 2300 and 10000', () => {
    const nu = VdiG1Transitional.nusselt(2500, 0.7, 0.02, 1);
    expect(nu).toBeGreaterThan(3.66);
    expect(() => VdiG1Transitional.nusselt(2500, 0.7, 0.02, 0.01)).toThrow(/d_i\/l/);
  });

  it('evaluates VDI G3 with wall Prandtl', () => {
    const nu = VdiG3Coil.nusselt(1000, 3, 3.1, 1e-3, 0.9e-3, 0.02, 0.4);
    expect(nu).toBeGreaterThan(3.66);
    expect(() => VdiG3Coil.nusselt(1000, 3, undefined, 1e-3, undefined, 0.02, 0.4))
      .toThrow(/T_surface_K/);
  });

  it('evaluates VDI G9 sphere and cylinder form factors', () => {
    const sphere = VdiG9PackedBed.nusselt(100, 0.7, 0.4, FlowGeometry.PACKED_BED);
    const cylinder = VdiG9PackedBed.nusselt(100, 0.7, 0.4, FlowGeometry.PACKED_BED_CYLINDER);
    expect(sphere).toBeGreaterThan(2);
    expect(cylinder / (sphere / (1 + 1.5 * (1 - 0.4)))).toBeCloseTo(1.6, 8);
    expect(() => VdiG9PackedBed.nusselt(100, 0.7, undefined, FlowGeometry.PACKED_BED))
      .toThrow(/epsilon/);
  });

  it('reads d_jet on VDI G10 jets', () => {
    const single = VdiG10Jet.single(1e4, 0.7, { d_jet: 0.01, H: 0.05, r: 0.04 });
    const array = VdiG10Jet.array(1e4, 0.7, { d_jet: 0.01, H: 0.05, f_jet: 0.0152 });
    expect(single).toBeGreaterThan(0);
    expect(array).toBeGreaterThan(0);
    expect(() => VdiG10Jet.single(1e4, 0.7, { H: 0.05, r: 0.04 })).toThrow(/d_jet/);
  });

  it('uses Whitaker pipe Pr^0.42 and plate (27)/(28)', () => {
    const re = 2e4;
    const pr = 0.7;
    expect(pipeDuctNu.whitakerPipe(re, pr, 1, 1)).toBeCloseTo(
      WHITAKER.PIPE_PREFACTOR * Math.pow(re, 0.83) * Math.pow(pr, 0.42),
      10,
    );
    const plate27 = WhitakerFlatPlate.nusselt(2e5, pr, 1, undefined);
    const plate28 = WhitakerFlatPlate.nusselt(2e5, pr, 1, 1);
    expect(plate27).toBeCloseTo(
      WHITAKER.PLATE_PREFACTOR * Math.pow(pr, WHITAKER.PLATE_PR_EXPONENT)
        * (Math.pow(2e5, WHITAKER.PLATE_RE_EXPONENT) - WHITAKER.PLATE_RE_OFFSET),
      10,
    );
    expect(plate27).toBeCloseTo(plate28, 10);
  });

  it('fails Whitaker inline tube banks and converts packed Re by (51)', () => {
    expect(() => WhitakerTubeBank.nusselt(2000, 0.7, 1, 1, FlowGeometry.TUBE_BANK_INLINE))
      .toThrow(/staggered/);
    const nu = WhitakerPackedBed.nusselt(60, 0.7, 0.4);
    const re = 60 / 0.6;
    const expected = (0.5 * Math.sqrt(re) + 0.2 * Math.pow(re, 2 / 3)) * Math.pow(0.7, 1 / 3);
    expect(nu).toBeCloseTo(expected, 10);
  });

  it('uses Zukauskas isolated-cylinder band and requires Pr_s above 1000', () => {
    const dims = { a: 0.02, S_T: 0.04, S_L: 0.04 };
    const isolated = ZukauskasNusselt.evaluate(500, 0.7, undefined, dims, FlowGeometry.TUBE_BANK_INLINE);
    expect(isolated).toBeGreaterThan(0);
    expect(() => ZukauskasNusselt.evaluate(5000, 0.7, undefined, dims, FlowGeometry.TUBE_BANK_INLINE))
      .toThrow(/Pr_s/);
    const nu = ZukauskasNusselt.evaluate(5000, 0.7, 0.72, dims, FlowGeometry.TUBE_BANK_INLINE);
    expect(nu).toBeGreaterThan(0);
  });

  it('builds tube-bank V_max and Raithby lengths', () => {
    expect(TubeBankFlow.maxVelocityFactor(FlowGeometry.TUBE_BANK_INLINE, { a: 0.02, S_T: 0.04, S_L: 0.04 }))
      .toBeCloseTo(2, 10);
    expect(RaithbyCharacteristicLength.cylinders(0.02, 0.04)).toBeGreaterThan(0);
    expect(RaithbyCharacteristicLength.spheres(0.02, 0.04)).toBeGreaterThan(0);
  });

  it('uses Churchill Darcy friction without a Re<3000 cut on gnielinski_v2', () => {
    const f = ChurchillPipeFriction.darcy(5000, 0, 0.02);
    expect(f).toBeGreaterThan(0);
    expect(pipeDuctNu.gnielinskiV2(2000, 0.7, 0, 0.02)).not.toBe(3.66);
  });

  it('keeps tube condensation C = 0.729', () => {
    expect(CONDENSATION.nusseltTubeCoeff).toBe(0.729);
  });

  it('uses the mixed opposing branch', () => {
    const aiding = naturalConvectionNu.mixedPowerSum(1000, 0.7, 1e6, 10, false);
    const opposing = naturalConvectionNu.mixedPowerSum(1000, 0.7, 1e6, 10, true);
    expect(opposing).toBeLessThan(aiding);
  });
});
