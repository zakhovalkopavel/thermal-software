import { LeidenfrostRequest } from '../../../../src/modules/thermodynamics/types/leidenfrost-request.type';
import { BoilingContactAngle } from '../../../../src/modules/thermodynamics/utils/boiling-contact-angle';

describe('BoilingContactAngle', () => {
  const of = (extra: Partial<LeidenfrostRequest>) =>
    BoilingContactAngle.of({ T_fluid_K: 300, P_Pa: 101325, ...extra } as LeidenfrostRequest);

  it('uses the caller value first', () => {
    expect(of({ compoundId: 'acetone', contactAngle_deg: 10 })).toEqual({ angle_deg: 10, assumed: false });
  });

  it('leaves water to the Leidenfrost gate', () => {
    expect(of({ compoundId: 'water' })).toEqual({ assumed: false });
  });

  it('uses zero for a cryogen and the measured angle for acetone', () => {
    expect(of({ compoundId: 'nitrogen' })).toEqual({ angle_deg: 0, assumed: false });
    expect(of({ compoundId: 'acetone' })).toEqual({ angle_deg: 42.5, assumed: false });
  });

  it('marks the angle of any other liquid as assumed', () => {
    expect(of({ compoundId: 'toluene' })).toEqual({ angle_deg: 42, assumed: true });
  });
});
