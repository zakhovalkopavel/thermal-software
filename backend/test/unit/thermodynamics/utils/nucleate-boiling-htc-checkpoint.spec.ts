import { CompoundLiquidBounds } from '../../../../src/common/thermal/utils/compound-data/compound-liquid-bounds';
import { AuthorCheckpoint } from '../../../../src/modules/heat-treatment/utils/author-checkpoint';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { CondensationFilmService } from '../../../../src/modules/thermodynamics/services/condensation-film.service';
import { DimensionlessCalculationService } from '../../../../src/modules/thermodynamics/services/dimensionless-calculation.service';
import { DimensionlessNumbersService } from '../../../../src/modules/thermodynamics/services/dimensionless-numbers.service';
import { DimensionlessPropsService } from '../../../../src/modules/thermodynamics/services/dimensionless-props.service';
import { FluidResolveService } from '../../../../src/modules/thermodynamics/services/fluid-resolve.service';
import { NusseltCompareService } from '../../../../src/modules/thermodynamics/services/nusselt-compare.service';
import { ChfFilmService } from '../../../../src/modules/thermodynamics/services/chf-film.service';
import { ChfService } from '../../../../src/modules/thermodynamics/services/chf.service';
import { PoolBoilingRangeService } from '../../../../src/modules/thermodynamics/services/pool-boiling-range.service';
import { FilmBoilingFilmService } from '../../../../src/modules/thermodynamics/services/film-boiling-film.service';
import { FlowBoilingFilmService } from '../../../../src/modules/thermodynamics/services/flow-boiling-film.service';
import { FluidizedBedFilmService } from '../../../../src/modules/thermodynamics/services/fluidized-bed-film.service';
import { SolidPropertyService } from '../../../../src/modules/thermodynamics/services/solid-property.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { PoolBoilingFilmService } from '../../../../src/modules/thermodynamics/services/pool-boiling-film.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { GORENFLO_POOL } from '../../../../src/modules/thermodynamics/constants/gorenflo-pool.constants';
import { NUCLEATE_BOILING_HTC_CHECKPOINT_REGISTER } from '../data/nucleate-boiling-htc-checkpoint-register.data';
import { HeatTransferProcessedStore } from './heat-transfer-processed-store';

type CheckpointPoint = {
  pressurePa: number;
  alpha_W_m2K: number;
  deltaT_K: number;
};

type CheckpointTable = {
  id: string;
  fluid?: string;
  tableFluidLabel?: string;
  pf_um_K?: number;
  pressurePa?: number;
  criticalPressurePa?: number;
  deltaT_K?: number;
  deltaT1_K?: number;
  alpha0Calc2009_W_m2K?: number;
  alpha0Calc2009HalfLastUnit_W_m2K?: number;
  alpha0Calc_W_m2K?: number;
  alpha1_W_m2K?: number;
  alpha2_W_m2K?: number;
  alpha1HalfLastUnit_W_m2K?: number;
  alpha2HalfLastUnit_W_m2K?: number;
  points?: Array<CheckpointPoint & { tolubinsky_W_m2K?: number }>;
};

type CheckpointFile = {
  content: string;
  tables: CheckpointTable[];
};

describe('nucleate-boiling HTC source checkpoints', () => {
  let service: DimensionlessCalculationService;
  const checkpoints = HeatTransferProcessedStore.load<CheckpointFile>(
    'nucleate-boiling-htc/checkpoints.json',
  );

  beforeEach(() => {
    const gasProps = new GasPropertiesService();
    const transport = new TransportService();
    const numbers = new DimensionlessNumbersService();
    const compoundFluidProps = new CompoundFluidPropsService(gasProps, transport);
    const props = new DimensionlessPropsService(
      numbers,
      new CondensationFilmService(compoundFluidProps),
      new PoolBoilingFilmService(compoundFluidProps),
      new FilmBoilingFilmService(compoundFluidProps),
      new FlowBoilingFilmService(compoundFluidProps),
      new FluidizedBedFilmService(compoundFluidProps, new SolidPropertyService()),
    );
    const fluidResolve = new FluidResolveService(gasProps, transport, compoundFluidProps);
    const poolRange = new PoolBoilingRangeService(
      new ChfService(new ChfFilmService(compoundFluidProps)),
      new PoolBoilingFilmService(compoundFluidProps),
    );
    service = new DimensionlessCalculationService(
      numbers,
      props,
      fluidResolve,
      new NusseltCompareService(numbers, props, fluidResolve, poolRange),
      poolRange,
    );
  });

  function waterHtc(args: {
    pressurePa: number;
    deltaT_K: number;
    correlation?: CorrelationName;
    Pc_Pa?: number;
  }): number {
    const bounds = CompoundLiquidBounds.forCompound('water', args.pressurePa);
    const tSat = bounds.boilingPoint_K;
    expect(tSat).toEqual(expect.any(Number));
    const result = service.nusselt({
      geometry: FlowGeometry.POOL_BOILING,
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      T_fluid_K: tSat!,
      T_surface_K: tSat! + args.deltaT_K,
      P_Pa: args.pressurePa,
      preferredCorrelation: args.correlation,
      poolBoiling: args.Pc_Pa === undefined ? undefined : { Pc_Pa: args.Pc_Pa },
    });
    expect(result.h_W_m2K).toEqual(expect.any(Number));
    return result.h_W_m2K!;
  }

  it('keeps every stored HTC as a printed source cell', () => {
    expect(checkpoints.content).toBe('checkpoints');
    const mikheev = HeatTransferProcessedStore.tableById(checkpoints.tables, 'mikheev1977Example41');
    expect(mikheev.points!.map((point) => point.alpha_W_m2K)).toEqual([7.05e4, 1.86e5]);
    const vdi = HeatTransferProcessedStore.tableById(checkpoints.tables, 'vdi2010Example1');
    expect([vdi.alpha0Calc_W_m2K, vdi.alpha1_W_m2K, vdi.alpha2_W_m2K]).toEqual([4130, 15770, 70000]);
    const table1 = HeatTransferProcessedStore.tableById(checkpoints.tables, 'vdi2010Table1Water');
    expect(table1.alpha0Calc2009_W_m2K).toBe(4130);
    const kobasko = HeatTransferProcessedStore.tableById(
      checkpoints.tables,
      'kobaskoHtFundamentalsTable7',
    );
    expect(kobasko.fluid).toBe('water salt solution');
    expect(kobasko.tableFluidLabel).toBe('water solution');
    expect(kobasko.points!.map((point) => point.tolubinsky_W_m2K))
      .toEqual([152_248, 193_929, 224_989, 271_273]);
    const example2 = HeatTransferProcessedStore.tableById(checkpoints.tables, 'vdi2010Example2');
    expect(example2.alpha0Calc_W_m2K).toBe(4370);
  });

  it('compares Auto pool-boiling h with Mikheev Example 4-1 printed α', () => {
    const source = HeatTransferProcessedStore.tableById(checkpoints.tables, 'mikheev1977Example41');
    const register = NUCLEATE_BOILING_HTC_CHECKPOINT_REGISTER.mikheev1977Example41;
    expect(register.points).toHaveLength(source.points!.length);
    for (const [index, point] of source.points!.entries()) {
      const computed = waterHtc({ pressurePa: point.pressurePa, deltaT_K: point.deltaT_K });
      const delta = computed - point.alpha_W_m2K;
      expect(delta).toBeCloseTo(register.points[index].delta_W_m2K, 6);
    }
  });

  it('compares Gorenflo h with VDI Example 1 printed α1 and α2', () => {
    const source = HeatTransferProcessedStore.tableById(checkpoints.tables, 'vdi2010Example1');
    const alpha1 = waterHtc({
      pressurePa: source.pressurePa!,
      deltaT_K: source.deltaT1_K!,
      correlation: CorrelationName.GorenfloPool,
      Pc_Pa: source.criticalPressurePa,
    });
    const alpha2 = waterHtc({
      pressurePa: source.pressurePa!,
      deltaT_K: source.deltaT_K!,
      correlation: CorrelationName.GorenfloPool,
      Pc_Pa: source.criticalPressurePa,
    });
    const printed1 = source.alpha1_W_m2K!;
    const printed2 = source.alpha2_W_m2K!;
    const delta1 = alpha1 - printed1;
    const delta2 = alpha2 - printed2;
    expect(delta1).toBeCloseTo(
      NUCLEATE_BOILING_HTC_CHECKPOINT_REGISTER.vdi2010Example1Alpha1.delta_W_m2K,
      6,
    );
    expect(delta2).toBeCloseTo(
      NUCLEATE_BOILING_HTC_CHECKPOINT_REGISTER.vdi2010Example1Alpha2.delta_W_m2K,
      6,
    );
    expect(AuthorCheckpoint.matchesRounding(alpha1, printed1, source.alpha1HalfLastUnit_W_m2K!)
      || NUCLEATE_BOILING_HTC_CHECKPOINT_REGISTER.vdi2010Example1Alpha1.status === 'deviation')
      .toBe(true);
    expect(AuthorCheckpoint.matchesRounding(alpha2, printed2, source.alpha2HalfLastUnit_W_m2K!)
      || NUCLEATE_BOILING_HTC_CHECKPOINT_REGISTER.vdi2010Example1Alpha2.status === 'deviation')
      .toBe(true);
  });

  it('reproduces VDI Table 1 water α0,calc from the printed Pf', () => {
    const row = HeatTransferProcessedStore.tableById(checkpoints.tables, 'vdi2010Table1Water');
    const computed = GORENFLO_POOL.alpha0CalcPrefactor
      * (row.pf_um_K! ** GORENFLO_POOL.alpha0CalcExponent);
    expect(AuthorCheckpoint.matchesRounding(
      computed,
      row.alpha0Calc2009_W_m2K! / GORENFLO_POOL.alpha0_kW_to_W,
      row.alpha0Calc2009HalfLastUnit_W_m2K! / GORENFLO_POOL.alpha0_kW_to_W,
    )).toBe(true);
    expect(NUCLEATE_BOILING_HTC_CHECKPOINT_REGISTER.vdi2010Table1WaterAlpha0Calc.status)
      .toBe('checked');
  });

  it('keeps Kobasko Table 7 and VDI Example 2 printed, without inventing missing inputs', () => {
    expect(NUCLEATE_BOILING_HTC_CHECKPOINT_REGISTER.kobaskoHtFundamentalsTable7.status)
      .toBe('input-not-printed');
    expect(NUCLEATE_BOILING_HTC_CHECKPOINT_REGISTER.vdi2010Example2.status)
      .toBe('input-not-printed');
    const kobasko = HeatTransferProcessedStore.tableById(
      checkpoints.tables,
      'kobaskoHtFundamentalsTable7',
    );
    expect(kobasko.points!.map((point) => point.tolubinsky_W_m2K)).toEqual([
      152_248, 193_929, 224_989, 271_273,
    ]);
  });
});
