import { CHF } from '../../../../src/modules/thermodynamics/constants/chf.constants';
import { ChfInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/chf-input.dto';
import { ChfGeometry } from '../../../../src/modules/thermodynamics/enums/chf-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { ChfFilmService } from '../../../../src/modules/thermodynamics/services/chf-film.service';
import { ChfService } from '../../../../src/modules/thermodynamics/services/chf.service';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';

/** Refs: RohsenowHartnettCho1998 (15.122); ElkassabgiLienhard1988 Figs. 3–6 and 8. */
describe('ChfService subcooling', () => {
  const chf = new ChfService(new ChfFilmService(
    new CompoundFluidPropsService(new GasPropertiesService(), new TransportService()),
  ));
  const water: ChfInputDto = {
    geometry: ChfGeometry.LargePlate,
    compoundId: 'water',
    phase: FluidPhase.Liquid,
    T_sat_K: 373.124,
    P_Pa: 101325,
  };
  const waterLikeOverrides = {
    rho_l: 958, rho_v: 0.6, mu_l: 2.8e-4, Cp_l: 4216, sigma: 0.059, h_fg: 2.257e6,
  };
  const ratio = (dto: ChfInputDto): number => {
    const result = chf.evaluate(dto);
    return result.q_crit_W_m2 / result.q_crit_sat_W_m2;
  };

  it('lets water pass the limit measured on organic liquids', () => {
    expect(ratio({ ...water, deltaT_sub_K: 40 })).toBeCloseTo(2.94, 1);
    expect(ratio({ ...water, deltaT_sub_K: 80 })).toBeCloseTo(4.87, 1);
  });

  it('agrees with the Ivey–Morris water data near 65 K in Fig. 8, about 4 times saturated', () => {
    const value = ratio({ ...water, deltaT_sub_K: 65 });
    expect(value).toBeGreaterThan(3.8);
    expect(value).toBeLessThan(4.4);
  });

  it('separates cold baths that shared one CHF under the limit', () => {
    expect(ratio({ ...water, deltaT_sub_K: 80 })).toBeGreaterThan(ratio({ ...water, deltaT_sub_K: 40 }));
  });

  it('treats the fluid alias and an unnamed default liquid as water', () => {
    const { compoundId: _omitted, ...unnamed } = water;
    expect(ratio({ ...unnamed, fluid: 'water', deltaT_sub_K: 60 })).toBeGreaterThan(CHF.subcoolFluxCap);
    expect(ratio({ ...unnamed, deltaT_sub_K: 60 })).toBeGreaterThan(CHF.subcoolFluxCap);
  });

  it('keeps the limit for an organic liquid', () => {
    const ethanol = { ...water, compoundId: 'ethanol', T_sat_K: 351.4, deltaT_sub_K: 100 };
    expect(ratio(ethanol)).toBeCloseTo(CHF.subcoolFluxCap, 8);
  });

  it('keeps the limit for overrides without a liquid name, as sent for salt solutions', () => {
    const { compoundId: _omitted, ...unnamed } = water;
    const solution = { ...unnamed, overrides: waterLikeOverrides, deltaT_sub_K: 80 };
    expect(ratio(solution)).toBeCloseTo(CHF.subcoolFluxCap, 8);
    expect(chf.evaluate(solution).warning).not.toContain('72 K');
  });

  it('warns only when water subcooling is above the tested range', () => {
    expect(chf.evaluate({ ...water, deltaT_sub_K: CHF.waterSubcoolDataMax_K }).warning).not.toContain('72 K');
    expect(chf.evaluate({ ...water, deltaT_sub_K: 80 }).warning).toContain('72 K');
  });

  it('warns when the subcooling factor is used beyond the tested wires', () => {
    const wire = { ...water, geometry: ChfGeometry.HorizontalCylinder, deltaT_sub_K: 40 };
    expect(chf.evaluate({ ...wire, length_m: 0.001 }).warning).toBeUndefined();
    expect(chf.evaluate({ ...wire, length_m: 0.02 }).warning).toContain('1.22–2.67 mm in diameter and is applied here to a 40 mm cylinder');
    expect(chf.evaluate({ ...water, deltaT_sub_K: 40 }).warning).toContain('a large plate');
  });

  it('says nothing about wires at saturation, where no subcooling factor is used', () => {
    expect(chf.evaluate(water).warning).toBeUndefined();
  });

  it('joins the range warning with the plate-size warning', () => {
    const { warning } = chf.evaluate({ ...water, length_m: 0.01, deltaT_sub_K: 80 });
    expect(warning).toContain('Plate size');
    expect(warning).toContain('Ivey–Morris');
  });

  it('leaves saturated water unchanged and refuses a cylinder without a radius', () => {
    expect(ratio(water)).toBe(1);
    expect(() => chf.evaluate({ ...water, geometry: ChfGeometry.HorizontalCylinder })).toThrow('length_m');
  });
});
