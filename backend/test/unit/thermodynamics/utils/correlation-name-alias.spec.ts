import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { CorrelationNameAlias } from '../../../../src/modules/thermodynamics/utils/correlation-name-alias';

describe('CorrelationNameAlias', () => {
  it('maps the retired G1 key onto gnielinski_turbulent', () => {
    expect(CorrelationNameAlias.resolve('vdi_g1_transitional'))
      .toBe(CorrelationName.GnielinskiTurbulent);
  });

  it('leaves a current key unchanged', () => {
    expect(CorrelationNameAlias.resolve(CorrelationName.Gnielinski))
      .toBe(CorrelationName.Gnielinski);
  });
});
