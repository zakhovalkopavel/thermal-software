import { KOBASKO_SRTP } from '../../../../src/modules/thermodynamics/constants/kobasko-srtp.constants';
import { KobaskoPartRadius } from '../../../../src/modules/thermodynamics/utils/kobasko-part-radius';
import { KobaskoSelfRegulated } from '../../../../src/modules/thermodynamics/utils/kobasko-self-regulated';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';

describe('KobaskoSelfRegulated', () => {
  it('recovers the printed powder-example superheats', () => {
    const start = KobaskoSelfRegulated.superheatStartK(
      KOBASKO_SRTP.waterPrefactor,
      20,
      0.009,
      700,
    );
    const end = KobaskoSelfRegulated.superheatEndK(KOBASKO_SRTP.waterPrefactor, 1000, 80);
    expect(start).toBeGreaterThan(25);
    expect(start).toBeLessThan(27);
    expect(end).toBeGreaterThan(8);
    expect(end).toBeLessThan(10);
  });

  it('returns no start superheat when the initial superheat is not positive', () => {
    expect(KobaskoSelfRegulated.superheatStartK(0.293, 20, 0.009, 0)).toBeUndefined();
  });

  it('returns no end superheat when convective HTC is missing', () => {
    expect(KobaskoSelfRegulated.superheatEndK(0.293, 0, 80)).toBeUndefined();
  });

  it('forms a positive Tolubinsky beta from saturation water-like properties', () => {
    const beta = KobaskoSelfRegulated.beta(0.68, 958, 0.6, 0.059, 2.26e6, 0.155, 1.76, 9.80665);
    expect(beta).toBeGreaterThan(0);
    expect(KobaskoSelfRegulated.prefactor(beta!)).toBeGreaterThan(0);
  });
});

describe('KobaskoPartRadius', () => {
  it('uses an explicit radius before the geometry radius', () => {
    expect(KobaskoPartRadius.of(FlowGeometry.HORIZONTAL_CYLINDER, { a: 0.02 }, 0.009)).toBe(0.009);
  });

  it('reads cylinder radius from geometry a', () => {
    expect(KobaskoPartRadius.of(FlowGeometry.HORIZONTAL_CYLINDER, { a: 0.009 })).toBe(0.009);
  });

  it('leaves a plate without a supplied radius unnamed', () => {
    expect(KobaskoPartRadius.of(FlowGeometry.VERTICAL_PLATE, { b: 0.4 })).toBeUndefined();
  });
});
