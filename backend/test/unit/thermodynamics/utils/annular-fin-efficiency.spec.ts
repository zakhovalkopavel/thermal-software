import { AnnularFinEfficiency } from '../../../../src/modules/thermodynamics/utils/annular-fin-efficiency';
import { BundleCondensation } from '../../../../src/modules/thermodynamics/utils/bundle-condensation';
import type { CondensationFilmProps } from '../../../../src/modules/thermodynamics/types/condensation-film-props.type';

describe('annular fin efficiency', () => {
  it('raises fin efficiency with conductivity and computes omitted eta_f', () => {
    const low = AnnularFinEfficiency.evaluate(8000, 15, 0.0004, 0.01, 0.012);
    const high = AnnularFinEfficiency.evaluate(8000, 400, 0.0004, 0.01, 0.012);
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThan(high);
    expect(high).toBeLessThanOrEqual(1);

    const film: CondensationFilmProps = {
      rho_l: 958, rho_v: 0.6, mu_l: 2.8e-4, lambda_l: 0.68, Cp_l: 4217,
      h_fg: 2.257e6, T_sat_K: 373.15, T_wall_K: 363.15, deltaT_K: 10, g_m_s2: 9.80665,
    };
    const dims = { a: 0.01, e: 0.002, p: 0.004, c: 0.0004 };
    const copper = BundleCondensation.finned(film, dims, undefined, 400);
    const steel = BundleCondensation.finned(film, dims, undefined, 15);
    const supplied = BundleCondensation.finned(film, dims, 0.9, undefined);
    expect(copper).toBeGreaterThan(steel);
    expect(supplied).toBeGreaterThan(0);
  });
});
