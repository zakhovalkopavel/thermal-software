import { CompoundLiquidBounds } from '../../../src/common/thermal/utils/compound-data';
import { BerensonMinimumFilm } from '../../../src/modules/thermodynamics/utils/berenson-minimum-film';
import { GroeneveldStewart } from '../../../src/modules/thermodynamics/utils/groeneveld-stewart';
import { HenryMinimumFilm } from '../../../src/modules/thermodynamics/utils/henry-minimum-film';
import { IloejeMinimumFilm } from '../../../src/modules/thermodynamics/utils/iloeje-minimum-film';
import { PetersonBajorek } from '../../../src/modules/thermodynamics/utils/peterson-bajorek';
import { MINIMUM_FILM } from '../../../src/modules/thermodynamics/constants/minimum-film.constants';

describe('Minimum-film formulas', () => {
  it('returns a positive Berenson superheat for saturated water properties', () => {
    const superheat = BerensonMinimumFilm.superheatK({
      rhoLiquid_kg_m3: 958,
      rhoVapour_kg_m3: 0.6,
      h_fg_J_kg: 2.257e6,
      vapourLambda_W_mK: 0.025,
      sigma_N_m: 0.059,
      liquidMu_Pa_s: 2.8e-4,
    });
    expect(superheat).toBeGreaterThan(20);
  });

  it('raises the Henry temperature above the Berenson value', () => {
    const temperature = HenryMinimumFilm.temperatureK({
      berensonTemperature_K: 520,
      T_fluid_K: 373.15,
      T_sat_K: 373.15,
      liquidLambda_W_mK: 0.68,
      liquidRho_kg_m3: 958,
      liquidCp_J_kgK: 4216,
      wallLambda_W_mK: 16,
      wallRho_kg_m3: 7900,
      wallCp_J_kgK: 500,
      h_fg_J_kg: 2.257e6,
    });
    expect(temperature).toBeGreaterThan(520);
  });

  it('evaluates the Iloeje pool limit and refuses negative quality', () => {
    expect(IloejeMinimumFilm.superheatK({
      berensonSuperheat_K: 150,
      quality: -0.1,
      massFlux_kg_m2s: 80,
    })).toBeUndefined();
    const pool = IloejeMinimumFilm.superheatK({
      berensonSuperheat_K: 150,
      quality: 0,
      massFlux_kg_m2s: 0,
    });
    expect(pool).toBeCloseTo(MINIMUM_FILM.iloejePrefactor * 150, 8);
    const inside = 80000 / MINIMUM_FILM.lbPerHrFt2PerKgM2s;
    const superheat = IloejeMinimumFilm.superheatK({
      berensonSuperheat_K: 150,
      quality: 0.3,
      massFlux_kg_m2s: inside,
    });
    expect(superheat).toBeGreaterThan(pool!);
    expect(IloejeMinimumFilm.outsidePrintedRange(inside)).toBe(false);
    expect(IloejeMinimumFilm.outsidePrintedRange(0)).toBe(true);
  });

  it('reproduces the printed Groeneveld–Stewart 1 atm temperature', () => {
    const temperature = GroeneveldStewart.temperatureK({
      P_Pa: 0.101e6,
      quality: 0,
      T_sat_K: 373.15,
      T_satAtLimit_K: 576.5,
      criticalPressure_Pa: 22.064e6,
    });
    expect(temperature! - 273.15).toBeCloseTo(289, 0);
    const T_satAtLimit_K = CompoundLiquidBounds.forCompound('water', 9e6).boilingPoint_K!;
    const T_satHot_K = CompoundLiquidBounds.forCompound('water', 12e6).boilingPoint_K!;
    const hot = GroeneveldStewart.temperatureK({
      P_Pa: 12e6,
      quality: 0,
      T_sat_K: T_satHot_K,
      T_satAtLimit_K,
      criticalPressure_Pa: 22.064e6,
    });
    expect(hot).toBeGreaterThan(T_satHot_K);
    const nearerCritical = GroeneveldStewart.temperatureK({
      P_Pa: 20e6,
      quality: 0,
      T_sat_K: CompoundLiquidBounds.forCompound('water', 20e6).boilingPoint_K!,
      T_satAtLimit_K,
      criticalPressure_Pa: 22.064e6,
    });
    expect(nearerCritical! - CompoundLiquidBounds.forCompound('water', 20e6).boilingPoint_K!)
      .toBeLessThan(hot! - T_satHot_K);
  });

  it('uses the Peterson–Bajorek smooth form when roughness is omitted', () => {
    const shared = {
      berensonTemperature_K: 520,
      T_sat_K: 373.15,
      T_fluid_K: 353.15,
      criticalTemperature_K: 647.1,
      liquidLambda_W_mK: 0.68,
      liquidRho_kg_m3: 958,
      liquidCp_J_kgK: 4216,
      wallLambda_W_mK: 16,
      wallRho_kg_m3: 7900,
      wallCp_J_kgK: 500,
      h_fg_J_kg: 2.257e6,
    };
    const smooth = PetersonBajorek.temperatureK(shared);
    const rough = PetersonBajorek.temperatureK({ ...shared, roughness_um: 1 });
    expect(smooth).toBeGreaterThan(373.15);
    expect(rough).toBeGreaterThan(373.15);
    expect(smooth).not.toBeCloseTo(rough!, 3);
    expect(PetersonBajorek.homogeneousK(373.15, 647.1)).toBeGreaterThan(373.15);
  });
});
