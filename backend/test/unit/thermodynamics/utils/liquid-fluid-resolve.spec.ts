import { BadRequestException } from '@nestjs/common';
import { LiquidFluidResolve } from '../../../../src/modules/thermodynamics/utils/liquid-fluid-resolve';
import { STANDARD_CONDITIONS } from '../../../../src/common/thermal/constants/standard-conditions.constants';

describe('LiquidFluidResolve', () => {
  it('accepts water at 20 °C and conventional 373.15 K at 1 atm', () => {
    expect(() =>
      LiquidFluidResolve.assertState(undefined, 'water', 293.15, STANDARD_CONDITIONS.PRESSURE_PA),
    ).not.toThrow();
    expect(() =>
      LiquidFluidResolve.assertState(undefined, 'water', 373.15, STANDARD_CONDITIONS.PRESSURE_PA),
    ).not.toThrow();
  });

  it('refuses water outside the liquid window', () => {
    expect(() =>
      LiquidFluidResolve.assertState(undefined, 'water', 250, STANDARD_CONDITIONS.PRESSURE_PA),
    ).toThrow(BadRequestException);
    expect(() =>
      LiquidFluidResolve.assertState(undefined, 'water', 400, STANDARD_CONDITIONS.PRESSURE_PA),
    ).toThrow(/not liquid/);
  });
});
