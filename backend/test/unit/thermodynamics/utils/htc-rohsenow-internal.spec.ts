import { CorrelationAuto } from '../../../../src/modules/thermodynamics/utils/correlation-auto';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FlowRegime } from '../../../../src/modules/thermodynamics/types/flow-regime.type';
import { DimensionlessInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { NotterSleicher } from '../../../../src/modules/thermodynamics/utils/notter-sleicher';
import { ManlapazChurchill } from '../../../../src/modules/thermodynamics/utils/manlapaz-churchill';
import { BhattiShahRough } from '../../../../src/modules/thermodynamics/utils/bhatti-shah-rough';
import { DuctLaminarEntry } from '../../../../src/modules/thermodynamics/utils/duct-laminar-entry';
import { ChurchillDuctNusselt } from '../../../../src/modules/thermodynamics/utils/churchill-duct-nusselt';
import { WallCondition } from '../../../../src/modules/thermodynamics/enums/wall-condition.enum';

describe('Rohsenow internal-flow keys', () => {
  const dto = { geometry: FlowGeometry.PIPE_CIRCULAR } as DimensionlessInputDto;

  it('evaluates Notter–Sleicher and switches pipe Auto on liquid-metal Pr', () => {
    const re = 5e4;
    const pr = 0.02;
    expect(NotterSleicher.nusselt(re, pr, undefined))
      .toBeCloseTo(4.8 + 0.0156 * Math.pow(re, 0.85) * Math.pow(pr, 0.93), 8);
    expect(NotterSleicher.nusselt(re, pr, WallCondition.UniformQ))
      .toBeCloseTo(6.3 + 0.0167 * Math.pow(re, 0.85) * Math.pow(pr, 0.93), 8);
    expect(() => NotterSleicher.nusselt(re, 0.7, undefined)).toThrow(/Pr/);
    expect(CorrelationAuto.best(FlowGeometry.PIPE_CIRCULAR, re, FlowRegime.TURBULENT, dto, 0, pr))
      .toBe(CorrelationName.NotterSleicher);
    expect(CorrelationAuto.best(FlowGeometry.PIPE_CIRCULAR, 4000, FlowRegime.TURBULENT, dto, 0, 0.7))
      .toBe(CorrelationName.Gnielinski);
    expect(CorrelationAuto.best(FlowGeometry.PIPE_CIRCULAR, 1000, FlowRegime.LAMINAR, dto, 0, 0.02))
      .toBe(CorrelationName.Mills);
  });

  it('evaluates Manlapaz–Churchill with the printed Dean exponent', () => {
    const re = 800;
    const pr = 5;
    const dims = { D: 0.02, D_c: 0.4 };
    const de = re * Math.sqrt(dims.D / dims.D_c);
    const x1 = Math.pow(1 + 957 / (de * de * pr), 3);
    const x2 = 1 + 0.477 / pr;
    const printed = Math.pow(
      Math.pow(3.657 + 4.343 / x1, 3) + 1.158 * Math.pow(de / x2, 1.5),
      1 / 3,
    );
    expect(ManlapazChurchill.nusselt(re, pr, dims, undefined)).toBeCloseTo(printed, 8);
    expect(() => ManlapazChurchill.nusselt(re, pr, { D: 0.02 }, undefined)).toThrow(/D_c/);
    expect(CorrelationAuto.best(FlowGeometry.HELICAL_COIL, re, FlowRegime.LAMINAR, dto))
      .toBe(CorrelationName.VdiG3Coil);
  });

  it('evaluates Bhatti–Shah on Nikuradse friction and refuses missing e', () => {
    const re = 5e4;
    const pr = 0.7;
    const a = 0.025;
    const e = 0.0002;
    const diameter = 2 * a;
    const inv = 3.48 - 1.737 * Math.log(e / a);
    const f = 1 / (inv * inv);
    const reRough = (e / diameter) * re * Math.sqrt(f / 2);
    const printed = (re * pr * (f / 2))
      / (1 + Math.sqrt(f / 2) * (4.5 * Math.pow(reRough, 0.2) * Math.pow(pr, 0.7) - 8.48));
    expect(BhattiShahRough.nusselt(re, pr, { a, e })).toBeCloseTo(printed, 8);
    expect(() => BhattiShahRough.nusselt(re, pr, { a })).toThrow(/roughness e/);
  });

  it('evaluates laminar entry and Churchill all-regime pipe Nu', () => {
    expect(DuctLaminarEntry.nusselt(
      FlowGeometry.PIPE_CIRCULAR, 500, 0.7, { a: 0.02, L: 2 }, undefined,
    )).toBeGreaterThan(4.364);
    expect(() => DuctLaminarEntry.nusselt(
      FlowGeometry.PIPE_CIRCULAR, 500, 0.7, { a: 0.02 }, undefined,
    )).toThrow(/length L/);
    const nu = ChurchillDuctNusselt.nusselt(
      FlowGeometry.PIPE_CIRCULAR, 4000, 0.7, { a: 0.02 }, undefined,
    );
    expect(nu).toBeGreaterThan(3.657);
  });
});
