import { CompoundLiquidBounds } from '../../../../src/common/thermal/utils/compound-data/compound-liquid-bounds';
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
import { NUCLEATE_BOILING_HTC_FIGURE_READ_REGISTER } from '../data/nucleate-boiling-htc-figure-read-register.data';
import { HeatTransferProcessedStore } from './heat-transfer-processed-store';

type FigureStation = {
  bulkSubcoolingK?: number;
  pressurePa?: number;
  alphaE_W_m2K: number;
  alphaR_W_m2K: number;
};

type FigureTable = {
  id: string;
  pressurePa?: number;
  heatFlux_W_m2?: number;
  stations: FigureStation[];
};

type FigureReadFile = {
  content: string;
  confidence: string;
  tables: FigureTable[];
};

describe('nucleate-boiling HTC figure reads', () => {
  let service: DimensionlessCalculationService;
  const figureReads = HeatTransferProcessedStore.load<FigureReadFile>(
    'tolubinsky1980/figure-reads.json',
  );
  const checkpoints = HeatTransferProcessedStore.load<unknown>(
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
    });
    expect(result.h_W_m2K).toEqual(expect.any(Number));
    return result.h_W_m2K!;
  }

  it('keeps figure reads out of the printed checkpoint dataset', () => {
    expect(figureReads.content).toBe('figure-reads');
    expect(figureReads.confidence).toBe('figure-read');
    const printed = JSON.stringify(checkpoints);
    const fig58 = HeatTransferProcessedStore.tableById(figureReads.tables, 'fig58');
    const fig59 = HeatTransferProcessedStore.tableById(figureReads.tables, 'fig59');
    for (const point of [...fig58.stations, ...fig59.stations]) {
      expect(printed).not.toContain(String(point.alphaE_W_m2K));
      expect(printed).not.toContain(String(point.alphaR_W_m2K));
    }
    expect(fig58.stations).toHaveLength(4);
    expect(fig59.stations).toHaveLength(6);
  });

  it('compares saturated-pool h with Tolubinsky Fig. 58 experimental α', () => {
    const fig58 = HeatTransferProcessedStore.tableById(figureReads.tables, 'fig58');
    const register = NUCLEATE_BOILING_HTC_FIGURE_READ_REGISTER.tolubinsky1980Fig58;
    expect(register.status).toBe('figure-read');
    const autoDeltas: number[] = [];
    const tolubinskyDeltas: number[] = [];
    for (const point of fig58.stations) {
      const alphaE = point.alphaE_W_m2K;
      const deltaT_K = fig58.heatFlux_W_m2! / alphaE;
      const auto = waterHtc({ pressurePa: fig58.pressurePa!, deltaT_K });
      const tolubinsky = waterHtc({
        pressurePa: fig58.pressurePa!,
        deltaT_K,
        correlation: CorrelationName.TolubinskyKobasko,
      });
      autoDeltas.push(auto - alphaE);
      tolubinskyDeltas.push(tolubinsky - alphaE);
    }
    expect(register.auto).toHaveLength(fig58.stations.length);
    expect(register.tolubinsky).toHaveLength(fig58.stations.length);
    for (const [index, delta] of autoDeltas.entries()) {
      expect(delta).toBeCloseTo(register.auto[index].delta_W_m2K, 6);
      expect(tolubinskyDeltas[index]).toBeCloseTo(register.tolubinsky[index].delta_W_m2K, 6);
    }
  });

  it('compares saturated-pool h with Tolubinsky Fig. 59 experimental α', () => {
    const fig59 = HeatTransferProcessedStore.tableById(figureReads.tables, 'fig59');
    const register = NUCLEATE_BOILING_HTC_FIGURE_READ_REGISTER.tolubinsky1980Fig59;
    expect(register.status).toBe('figure-read');
    const autoDeltas: number[] = [];
    const tolubinskyDeltas: number[] = [];
    for (const point of fig59.stations) {
      const alphaE = point.alphaE_W_m2K;
      const deltaT_K = fig59.heatFlux_W_m2! / alphaE;
      const pressurePa = point.pressurePa!;
      const auto = waterHtc({ pressurePa, deltaT_K });
      const tolubinsky = waterHtc({
        pressurePa,
        deltaT_K,
        correlation: CorrelationName.TolubinskyKobasko,
      });
      autoDeltas.push(auto - alphaE);
      tolubinskyDeltas.push(tolubinsky - alphaE);
    }
    expect(register.auto).toHaveLength(fig59.stations.length);
    expect(register.tolubinsky).toHaveLength(fig59.stations.length);
    for (const [index, delta] of autoDeltas.entries()) {
      expect(delta).toBeCloseTo(register.auto[index].delta_W_m2K, 6);
      expect(tolubinskyDeltas[index]).toBeCloseTo(register.tolubinsky[index].delta_W_m2K, 6);
    }
  });
});
