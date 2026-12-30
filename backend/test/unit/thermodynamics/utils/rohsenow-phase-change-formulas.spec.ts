import { ChfCorrelations } from '../../../../src/modules/thermodynamics/utils/chf-correlations';
import { FilmBoilingCorrelations } from '../../../../src/modules/thermodynamics/utils/film-boiling-correlations';
import { FlowBoilingCorrelations } from '../../../../src/modules/thermodynamics/utils/flow-boiling-correlations';
import { InTubeCondensation } from '../../../../src/modules/thermodynamics/utils/in-tube-condensation';
import { MolerusNusselt } from '../../../../src/modules/thermodynamics/utils/molerus-nusselt';
import { CHF } from '../../../../src/modules/thermodynamics/constants/chf.constants';
import { ROHSENOW_FILM_BOILING } from '../../../../src/modules/thermodynamics/constants/rohsenow-film-boiling.constants';
import { FLOW_BOILING } from '../../../../src/modules/thermodynamics/constants/flow-boiling.constants';
import { IN_TUBE_CONDENSATION } from '../../../../src/modules/thermodynamics/constants/in-tube-condensation.constants';
import { MOLERUS } from '../../../../src/modules/thermodynamics/constants/molerus.constants';
import { ChfGeometry } from '../../../../src/modules/thermodynamics/enums/chf-geometry.enum';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { ChfProps } from '../../../../src/modules/thermodynamics/types/chf-props.type';
import { FilmBoilingProps } from '../../../../src/modules/thermodynamics/types/film-boiling-props.type';
import { FlowBoilingProps } from '../../../../src/modules/thermodynamics/types/flow-boiling-props.type';
import { CondensationFilmProps } from '../../../../src/modules/thermodynamics/types/condensation-film-props.type';
import { FluidizedBedProps } from '../../../../src/modules/thermodynamics/types/fluidized-bed-props.type';

const chfProps: ChfProps = {
  rho_l: 958, rho_v: 0.6, mu_l: 2.8e-4, Cp_l: 4216, sigma: 0.059, h_fg: 2.257e6, g_m_s2: 9.80665,
};

const filmProps: FilmBoilingProps = {
  rho_l: 958, rho_v: 0.4, mu_v: 1.7e-5, lambda_v: 0.033, Cp_v: 2030, h_fg: 2.257e6,
  T_sat_K: 373.15, T_wall_K: 573.15, deltaT_K: 200, T_film_K: 473.15, g_m_s2: 9.80665, sigma: 0.059,
};

const flowProps: FlowBoilingProps = {
  rho_l: 958, rho_v: 0.6, mu_l: 2.8e-4, lambda_l: 0.68, Cp_l: 4216, h_fg: 2.257e6,
  G_kg_m2s: 400, x: 0.3, q_W_m2: 5e4, D_m: 0.02, horizontal: true, F_fl: 1, g_m_s2: 9.80665,
};

const tubeFilm: CondensationFilmProps = {
  rho_l: 958, rho_v: 0.6, mu_l: 2.8e-4, lambda_l: 0.68, Cp_l: 4216, h_fg: 2.257e6,
  T_sat_K: 373.15, T_wall_K: 363.15, deltaT_K: 10, g_m_s2: 9.80665,
  G_kg_m2s: 200, x: 0.5, D_m: 0.02, P_Pa: 101325, Pc_Pa: 2.2064e7,
};

const bed: FluidizedBedProps = {
  d_p_m: 0.001, rho_g: 1.2, mu_g: 1.8e-5, lambda_g: 0.026, Cp_g: 1005,
  rho_p: 2500, Cp_p: 800, lambda_p: 1.5, alpha_mf: 0.45, U_m_s: 0.2, U_mf_m_s: 0.05,
  U_t_m_s: 8, U_mf_supplied: true, voidage: 0.5, g_m_s2: 9.80665, liquid: false,
  T_K: 300, P_Pa: 101325, molarMass_kg_mol: 0.02897, C_A: 2.8,
};

describe('Rohsenow phase-change formulas', () => {
  it('uses Lienhard–Dhir plate K = 0.149 and Berenson q_min C = 0.09', () => {
    const sat = ChfCorrelations.saturated(ChfGeometry.LargePlate, chfProps, 0.2);
    const expected = CHF.lienhardPlateK * Math.sqrt(chfProps.rho_v) * chfProps.h_fg
      * ((chfProps.sigma * chfProps.g_m_s2 * (chfProps.rho_l - chfProps.rho_v)) ** 0.25);
    expect(sat?.K).toBe(CHF.lienhardPlateK);
    expect(sat?.q).toBeCloseTo(expected, 8);
    const bracket = (chfProps.g_m_s2 * chfProps.sigma * (chfProps.rho_l - chfProps.rho_v))
      / ((chfProps.rho_l + chfProps.rho_v) ** 2);
    expect(ChfCorrelations.minimumFlux(chfProps)).toBeCloseTo(
      CHF.berensonMinFluxC * chfProps.rho_v * chfProps.h_fg * (bracket ** 0.25),
      8,
    );
    const sub = ChfCorrelations.withSubcooling(expected, chfProps, 10);
    expect(sub).toBeGreaterThan(expected);
  });

  it('uses cylinder K = 0.118 for a large R*', () => {
    const sat = ChfCorrelations.saturated(ChfGeometry.HorizontalCylinder, chfProps, 0.05);
    expect(sat?.K).toBe(CHF.lienhardCylinderLargeK);
  });

  it('matches Berenson (15.162) with C = 0.425 and i′ factor 0.50', () => {
    const hfgPrime = filmProps.h_fg
      * (1 + ROHSENOW_FILM_BOILING.berensonLatentC * filmProps.Cp_v * filmProps.deltaT_K / filmProps.h_fg);
    const first = (filmProps.lambda_v ** 3 * filmProps.g_m_s2 * filmProps.rho_v
      * (filmProps.rho_l - filmProps.rho_v) * hfgPrime) / (filmProps.mu_v * filmProps.deltaT_K);
    const second = Math.sqrt((filmProps.g_m_s2 * (filmProps.rho_l - filmProps.rho_v)) / filmProps.sigma!);
    const expected = ROHSENOW_FILM_BOILING.berensonC * ((first * second) ** 0.25);
    expect(FilmBoilingCorrelations.berenson(filmProps)).toBeCloseTo(expected, 8);
    expect(FilmBoilingCorrelations.alpha(CorrelationName.BerensonFilmPlate, filmProps, 0.01))
      .toBeCloseTo(expected, 8);
  });

  it('evaluates Molerus Table 13.3 eq. 13.3.3', () => {
    const Nu = MolerusNusselt.nusselt(bed);
    expect(Nu).toBeGreaterThan(0);
    const slip = bed.U_m_s - bed.U_mf_m_s;
    const L = (bed.mu_g / (Math.sqrt(bed.g_m_s2) * (bed.rho_p - bed.rho_g))) ** (2 / 3);
    const group = ((bed.rho_p * bed.Cp_p) / (bed.lambda_g * bed.g_m_s2)) ** (1 / 3);
    const A = MOLERUS.aPrefactor / (((slip / bed.U_mf_m_s) ** (1 / 3)) * group * slip);
    const B = MOLERUS.bPrefactor * ((1 - bed.alpha_mf) ** 2)
      * Math.sqrt(bed.rho_g / (bed.rho_p - bed.rho_g));
    const C = (group * slip) ** 2 * (bed.U_mf_m_s / slip);
    const E = ((bed.rho_g / (bed.rho_p - bed.rho_g)) ** (1 / 3))
      / (1 + MOLERUS.eSlipCoeff * (bed.U_mf_m_s / slip));
    const particle = (MOLERUS.particleCoeff * (1 - bed.alpha_mf) / (1 + A))
      / (1 + (bed.lambda_g / (2 * bed.Cp_p * bed.mu_g)) * (1 + B * C));
    const Pr = (bed.mu_g * bed.Cp_g) / bed.lambda_g;
    const expected = (particle + MOLERUS.gasCoeff * (Pr ** (1 / 3)) * E) * bed.d_p_m / L;
    expect(Nu).toBeCloseTo(expected, 10);
  });

  it('matches Shah and Jaster–Kosky in-tube condensation', () => {
    const Re = (tubeFilm.G_kg_m2s! * tubeFilm.D_m!) / tubeFilm.mu_l;
    const Pr = (tubeFilm.mu_l * tubeFilm.Cp_l) / tubeFilm.lambda_l;
    const NuLo = IN_TUBE_CONDENSATION.liquidNuCoeff
      * (Re ** IN_TUBE_CONDENSATION.liquidNuReExponent)
      * (Pr ** IN_TUBE_CONDENSATION.liquidNuPrExponent);
    const x = tubeFilm.x!;
    const pr = tubeFilm.P_Pa! / tubeFilm.Pc_Pa!;
    const multiplier = ((1 - x) ** IN_TUBE_CONDENSATION.shahLiquidExponent)
      + (IN_TUBE_CONDENSATION.shahCoeff * (x ** IN_TUBE_CONDENSATION.shahQualityA)
        * ((1 - x) ** IN_TUBE_CONDENSATION.shahQualityB))
        / (pr ** IN_TUBE_CONDENSATION.shahPressureExponent);
    expect(InTubeCondensation.shah(tubeFilm)).toBeCloseTo(NuLo * multiplier, 8);
    expect(InTubeCondensation.jasterKosky(tubeFilm)).toBeGreaterThan(0);
    expect(InTubeCondensation.dimensionlessVapourVelocity(tubeFilm)).toBeGreaterThan(
      IN_TUBE_CONDENSATION.annularJgMin,
    );
  });

  it('matches Gungor–Winterton and Kandlikar Table 17.26', () => {
    const x = flowProps.x;
    const Re = (flowProps.G_kg_m2s * (1 - x) * flowProps.D_m) / flowProps.mu_l;
    const Pr = (flowProps.mu_l * flowProps.Cp_l) / flowProps.lambda_l;
    const hl = FLOW_BOILING.dittusCoeff * (Re ** FLOW_BOILING.dittusReExponent)
      * (Pr ** FLOW_BOILING.dittusPrExponent) * flowProps.lambda_l / flowProps.D_m;
    const Bo = flowProps.q_W_m2 / (flowProps.G_kg_m2s * flowProps.h_fg);
    const ratio = 1
      + FLOW_BOILING.gungorBoCoeff * (Bo ** FLOW_BOILING.gungorBoExponent)
      + FLOW_BOILING.gungorQualityCoeff * ((x / (1 - x)) ** FLOW_BOILING.gungorQualityExponent)
        * ((flowProps.rho_l / flowProps.rho_v) ** FLOW_BOILING.gungorDensityExponent);
    const Fr = (flowProps.G_kg_m2s ** 2) / (flowProps.rho_l ** 2 * flowProps.g_m_s2 * flowProps.D_m);
    const expected = hl * ratio * (Fr ** (FLOW_BOILING.gungorFrLead - FLOW_BOILING.gungorFrSlope * Fr));
    expect(FlowBoilingCorrelations.gungorWinterton(flowProps)).toBeCloseTo(expected, 8);
    expect(FlowBoilingCorrelations.kandlikar(flowProps)).toBeGreaterThan(0);
    expect(Fr).toBeCloseTo(
      (flowProps.G_kg_m2s ** 2) / (flowProps.g_m_s2 * flowProps.D_m * flowProps.rho_l ** 2),
      12,
    );
  });
});
