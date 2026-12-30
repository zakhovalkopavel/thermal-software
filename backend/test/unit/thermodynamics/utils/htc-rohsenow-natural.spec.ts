import { CorrelationAuto } from '../../../../src/modules/thermodynamics/utils/correlation-auto';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FlowRegime } from '../../../../src/modules/thermodynamics/types/flow-regime.type';
import { DimensionlessInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { RaithbyHollandsExternal } from '../../../../src/modules/thermodynamics/utils/raithby-hollands-external';
import { EnclosureNusselt } from '../../../../src/modules/thermodynamics/utils/enclosure-nusselt';
import { BundleCondensation } from '../../../../src/modules/thermodynamics/utils/bundle-condensation';
import { CondensationFilmProps } from '../../../../src/modules/thermodynamics/types/condensation-film-props.type';

describe('Rohsenow natural-convection and bundle keys', () => {
  const dto = { geometry: FlowGeometry.VERTICAL_PLATE } as DimensionlessInputDto;

  it('keeps Raithby vertical-plate Nu continuous across Ra = 1e9', () => {
    const pr = 0.71;
    const below = RaithbyHollandsExternal.verticalPlate(1e9 * (1 - 1e-6), pr);
    const above = RaithbyHollandsExternal.verticalPlate(1e9 * (1 + 1e-6), pr);
    expect(Math.abs(above - below) / below).toBeLessThan(1e-4);
    expect(CorrelationAuto.best(FlowGeometry.VERTICAL_PLATE, 0, FlowRegime.NATURAL, dto))
      .toBe(CorrelationName.ChurchillChu);
  });

  it('evaluates the remaining Raithby–Hollands keys', () => {
    const pr = 0.71;
    const ra = 1e6;
    expect(RaithbyHollandsExternal.hotUp(ra, pr)).toBeGreaterThan(1);
    const nuT = 0.527 * Math.pow(ra, 0.2)
      / Math.pow(1 + Math.pow(1.9 / pr, 0.9), 2 / 9);
    expect(RaithbyHollandsExternal.hotDown(ra, pr))
      .toBeCloseTo(2.5 / Math.log(1 + 2.5 / nuT), 8);
    expect(RaithbyHollandsExternal.horizontalCylinder(ra, pr)).toBeGreaterThan(1);
    expect(() => RaithbyHollandsExternal.verticalCylinder(ra, pr, { b: 0.5 }))
      .toThrow(/radius a/);
    expect(RaithbyHollandsExternal.verticalCylinder(ra, pr, { a: 0.02, b: 0.5 }))
      .toBeGreaterThan(RaithbyHollandsExternal.verticalPlate(ra, pr));
  });

  it('evaluates enclosure keys and inclined-cavity Auto', () => {
    const gases = { a: 0.02, b: 0.4 };
    expect(EnclosureNusselt.verticalGases(1e5, 0.71, gases)).toBeGreaterThan(1);
    expect(EnclosureNusselt.verticalLiquids(1e5, 7, gases)).toBeGreaterThan(1);
    expect(EnclosureNusselt.hollandsPrandtl(1e5, 0.71)).toBeGreaterThan(1);
    expect(EnclosureNusselt.inclined(1e5, 0.71, { ...gases, angle_deg: 30 })).toBeGreaterThan(1);
    expect(() => EnclosureNusselt.inclined(1e5, 0.71, gases)).toThrow(/angle_deg/);
    expect(CorrelationAuto.best(FlowGeometry.INCLINED_CAVITY, 0, FlowRegime.NATURAL, dto))
      .toBe(CorrelationName.InclinedCavity);
    expect(CorrelationAuto.best(FlowGeometry.VERTICAL_CAVITY, 0, FlowRegime.NATURAL, dto))
      .toBe(CorrelationName.MacGregorEmery);
  });

  it('evaluates bundle and finned condensation', () => {
    const film: CondensationFilmProps = {
      rho_l: 958, rho_v: 0.6, mu_l: 2.8e-4, lambda_l: 0.68, Cp_l: 4217,
      h_fg: 2.257e6, T_sat_K: 373.15, T_wall_K: 363.15, deltaT_K: 10, g_m_s2: 9.80665,
    };
    const diameter = 0.02;
    const single = 0.728 * Math.pow(
      film.rho_l * (film.rho_l - film.rho_v) * film.g_m_s2 * film.h_fg * diameter ** 3
        / (film.mu_l * film.lambda_l * film.deltaT_K),
      0.25,
    );
    expect(BundleCondensation.tubeBundle(film, diameter, 4)).toBeCloseTo(single * 4 ** -0.25, 8);
    expect(() => BundleCondensation.tubeBundle(film, diameter, undefined)).toThrow(/N_L/);
    expect(BundleCondensation.finned(film, { a: 0.01, e: 0.002, p: 0.004, c: 0.0004 }, 0.9, undefined))
      .toBeGreaterThan(0);
    expect(() => BundleCondensation.finned(
      film, { a: 0.01, e: 0.002, p: 0.004, c: 0.0004 }, undefined, undefined,
    )).toThrow(/eta_f|lambda_f/);
    expect(CorrelationAuto.best(
      FlowGeometry.CONDENSATION_HORIZONTAL_TUBE_BUNDLE, 0, FlowRegime.LAMINAR, dto,
    )).toBe(CorrelationName.NusseltCondensationBundle);
  });
});
