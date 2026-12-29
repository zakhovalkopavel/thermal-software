import {
  IsArray, IsEnum, IsIn, IsNumber, IsObject, IsOptional, IsBoolean, IsString, ValidateNested,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FlowGeometry } from '../../enums/flow-geometry.enum';
import { FluidPhase } from '../../enums/fluid-phase.enum';
import { FlowRegime } from '../../types/flow-regime.type';
import { CorrelationName } from '../../types/correlation-name.type';
import { WallCondition } from '../../enums/wall-condition.enum';
import { HeatedWall } from '../../enums/heated-wall.enum';
import { KnownFluid } from '../../types/known-fluid.type';
import { KnownFluids } from '../../utils/known-fluids';
import { GeometryDimsDto } from '../geometry/geometry-dims.dto';
import { CondensationFilmInputDto } from './condensation-film-input.dto';
import { PoolBoilingInputDto } from './pool-boiling-input.dto';
import { FilmBoilingInputDto } from './film-boiling-input.dto';
import { FluidizedBedInputDto } from './fluidized-bed-input.dto';
import { FlowBoilingInputDto } from './flow-boiling-input.dto';
import { HtcSurfaceInputDto } from './htc-surface-input.dto';
import { GasRadiationInputDto } from './gas-radiation-input.dto';
import { KobaskoHintInputDto } from './kobasko-hint-input.dto';
import { TransferSide } from '../../enums/transfer-side.enum';
import { STANDARD_CONDITIONS } from '../../../../common/thermal';

/** Standard temperature [K] — used as default bulk temperature when none supplied. */
const T_DEFAULT = STANDARD_CONDITIONS.TEMPERATURE_K;
const P_DEFAULT = STANDARD_CONDITIONS.PRESSURE_PA;

/**
 * Input for the full dimensionless-number + Nusselt correlation endpoint.
 *
 * Fluid identification — choose one:
 *   (A) Set `compoundId` to a catalogue id from GET /compounds/search (name slug).
 *   (B) Set `fluid` to a FLUID_REGISTRY key (e.g. "N2", "air", "CO2").
 *   (C) Set `fluid = "gas_mix"` and provide a `composition` map of mole fractions.
 *
 * Defaults:
 *   T_fluid_K = 293.15 K  (standard temperature, ISO 1)
 *   w_m_s     = 0         (natural convection mode — Re = 0, regime resolved as NATURAL)
 *   P_Pa      = 101325 Pa (standard atmospheric pressure)
 *   g_m_s2    = 9.80665   (standard gravity)
 */
export class DimensionlessInputDto {
  @ApiProperty({
    enum: FlowGeometry,
    description:
      'Flow/body geometry key. Determines which dimension fields (a, b, c …) are required ' +
      'in `dimensions` and which Nusselt correlations are available. ' +
      'See GET /thermodynamics/geometry/list for the full list with required dimensions.',
    example: FlowGeometry.PIPE_CIRCULAR,
  })
  @IsEnum(FlowGeometry)
  geometry: FlowGeometry;

  // ── Fluid by catalogue id / name + conditions ─────────────────
  @ApiPropertyOptional({
    description:
      'Catalogue compoundId from search (name with spaces as `_`; `_1`/`_2`/… on collisions). '
      + 'Alternative to `fluid`.',
    example: 'nitrogen',
  })
  @IsOptional() @IsString()
  compoundId?: string;

  @ApiPropertyOptional({
    description:
      `FLUID_REGISTRY key or "gas_mix". One of: ${KnownFluids.description()}. ` +
      'Required when `composition` / `compoundId` is absent.',
    example: 'N2',
  })
  @IsOptional() @IsString()
  @IsIn(KnownFluids.allowedNames())
  fluid?: KnownFluid;

  @ApiPropertyOptional({
    description:
      'Mole fractions by species key — required when `fluid = "gas_mix"` or when `fluid` is absent. ' +
      'Values must sum to 1.',
    example: { N2: 0.79, O2: 0.21 },
  })
  @IsOptional() @IsObject() composition?: Record<string, number>;

  @ApiPropertyOptional({
    enum: FluidPhase,
    description:
      'Fluid phase. Default gas. Liquid uses available catalogue liquid μ/λ/ρ/Cp '
      + '(compoundId, or water/H2O). Mixtures are not supported for liquid.',
    default: FluidPhase.Gas,
  })
  @IsOptional() @IsEnum(FluidPhase)
  phase?: FluidPhase;

  @ApiPropertyOptional({
    description: `Fluid bulk temperature [K]. Default: ${T_DEFAULT} K (ISO 1 standard temperature). Must be > 0.`,
    default: T_DEFAULT,
    minimum: 1,
    example: 600,
  })
  @IsOptional() @IsNumber()
  @Transform(({ value }) => value ?? T_DEFAULT)
  T_fluid_K?: number = T_DEFAULT;

  @ApiPropertyOptional({
    description:
      'Surface / wall temperature [K]. Required for Gr and Ra calculations ' +
      '(natural/mixed convection). Must be > 0.',
    minimum: 1,
    example: 800,
  })
  @IsOptional() @IsNumber() T_surface_K?: number;

  @ApiPropertyOptional({
    description: `Absolute pressure [Pa]. Default: ${P_DEFAULT} Pa (standard atmospheric).`,
    default: P_DEFAULT,
    minimum: 1,
    example: 101325,
  })
  @Transform(({ value }) => value ?? P_DEFAULT)
  @IsOptional() @IsNumber() P_Pa?: number;

  @ApiPropertyOptional({
    description:
      'Flow velocity [m/s]. Default: 0 → natural convection regime (Re = 0). ' +
      'Set to a positive value for forced or mixed convection.',
    default: 0,
    minimum: 0,
    example: 5,
  })
  @IsOptional() @IsNumber()
  @Transform(({ value }) => value ?? 0)
  w_m_s?: number = 0;

  // ── Geometry ──────────────────────────────────────────────────────────
  @ApiPropertyOptional({
    type: GeometryDimsDto,
    description:
      'Geometry dimensions object. Required fields depend on `geometry` — ' +
      'see GET /thermodynamics/geometry/list. ' +
      'Example for pipe_circular: {"a": 0.05}; for sphere_forced: {"a": 0.03}; ' +
      'for vertical_plate: {"b": 0.4}.',
  })
  @IsOptional() @ValidateNested() @Type(() => GeometryDimsDto)
  dimensions?: GeometryDimsDto;

  @ApiPropertyOptional({
    type: CondensationFilmInputDto,
    description:
      'Optional condensation film properties. For condensation_* geometries: '
      + 'water auto-fills missing fields from T_sat / P; other fluids need full overrides. '
      + 'T_sat defaults to T_fluid_K; wall temperature is T_surface_K.',
  })
  @IsOptional() @ValidateNested() @Type(() => CondensationFilmInputDto)
  condensation?: CondensationFilmInputDto;

  @ApiPropertyOptional({
    type: PoolBoilingInputDto,
    description:
      'Optional nucleate pool-boiling properties. For pool_boiling: '
      + 'water auto-fills missing fields from T_sat / P; other fluids need full overrides. '
      + 'T_sat defaults to T_fluid_K; wall temperature is T_surface_K.',
  })
  @IsOptional() @ValidateNested() @Type(() => PoolBoilingInputDto)
  poolBoiling?: PoolBoilingInputDto;

  @ApiPropertyOptional({
    type: FilmBoilingInputDto,
    description:
      'Optional film-boiling properties. For film_boiling_* geometries: '
      + 'water auto-fills missing fields from T_sat / P; other fluids need full overrides. '
      + 'T_sat defaults to T_fluid_K; wall temperature is T_surface_K.',
  })
  @IsOptional() @ValidateNested() @Type(() => FilmBoilingInputDto)
  filmBoiling?: FilmBoilingInputDto;

  @ApiPropertyOptional({
    type: FluidizedBedInputDto,
    description: 'Fluidized-bed particle inputs. U_mf is optional and is computed from VDI M5 eq. (2a) when omitted.',
  })
  @IsOptional() @ValidateNested() @Type(() => FluidizedBedInputDto)
  fluidizedBed?: FluidizedBedInputDto;

  @ApiPropertyOptional({
    type: FlowBoilingInputDto,
    description: 'In-tube saturated flow-boiling mass flux, quality and heat flux.',
  })
  @IsOptional() @ValidateNested() @Type(() => FlowBoilingInputDto)
  flowBoiling?: FlowBoilingInputDto;

  // ── Gravity ───────────────────────────────────────────────────────────
  @ApiPropertyOptional({
    description:
      'Gravitational acceleration [m/s²]. Default: 9.80665 (standard Earth gravity). ' +
      'Override for non-standard conditions (e.g. elevated platform or simulation).',
    default: 9.80665,
    minimum: 0,
    example: 9.80665,
  })
  @IsOptional() @IsNumber() g_m_s2?: number;

  // ── Control ───────────────────────────────────────────────────────────
  @ApiPropertyOptional({
    enum: FlowRegime,
    description:
      'Force a specific flow regime instead of auto-detection from Re/Ra values. ' +
      'Useful when you know the regime a priori.',
  })
  @IsOptional() @IsEnum(FlowRegime) forceRegime?: FlowRegime;

  @ApiPropertyOptional({
    description:
      'Preferred Nusselt correlation name. The system will attempt to use this correlation; ' +
      'if it is out of validity range the best-available correlation is used instead ' +
      '(see `preferredRejectedReason` in response).',
  })
  @IsOptional() @IsString() preferredCorrelation?: CorrelationName;

  @ApiPropertyOptional({
    description: 'When true, the response includes Nu from all applicable correlations in `allCorrelations`.',
    default: false,
  })
  @IsOptional() @IsBoolean() compareAll?: boolean;

  @ApiPropertyOptional({
    type: [String],
    description:
      'Selected comparison set of correlation keys. When supplied, `allCorrelations` contains only these keys. '
      + '`compareAll` still evaluates every applicable key.',
  })
  @IsOptional() @IsArray() @IsString({ each: true })
  compareKeys?: CorrelationName[];

  @ApiPropertyOptional({
    enum: TransferSide,
    description:
      'Internal or external transfer. When supplied, a geometry on the other side returns 400. '
      + 'Internal / external is a filter, not a second geometry name.',
  })
  @IsOptional() @IsEnum(TransferSide) transferSide?: TransferSide;

  @ApiPropertyOptional({ type: HtcSurfaceInputDto, description: 'Surface material or scalar emissivity.' })
  @IsOptional() @ValidateNested() @Type(() => HtcSurfaceInputDto)
  surface?: HtcSurfaceInputDto;

  @ApiPropertyOptional({
    type: KobaskoHintInputDto,
    description: 'Optional Kobasko inputs for the nucleate window: T_o, part radius, and object geometry for α_conv.',
  })
  @IsOptional() @ValidateNested() @Type(() => KobaskoHintInputDto)
  kobasko?: KobaskoHintInputDto;

  @ApiPropertyOptional({
    type: GasRadiationInputDto,
    description: 'External-flow gas enclosure. Internal ducts use the duct as the enclosure.',
  })
  @IsOptional() @ValidateNested() @Type(() => GasRadiationInputDto)
  gasRadiation?: GasRadiationInputDto;

  @ApiPropertyOptional({
    description: 'When true, uses mass-diffusion-based correlation (Schmidt number replaces Prandtl).',
    default: false,
  })
  @IsOptional() @IsBoolean() isDiffusion?: boolean;

  @ApiPropertyOptional({
    description: 'True = fluid is being heated by the surface; affects wall-correction factor. Default: false.',
    default: false,
  })
  @IsOptional() @IsBoolean() isHeating?: boolean;

  @ApiPropertyOptional({
    description: 'When true, mixed convection uses the opposing-flow minus branch of Incropera (9.64).',
    default: false,
  })
  @IsOptional() @IsBoolean() opposingFlow?: boolean;

  @ApiPropertyOptional({
    enum: WallCondition,
    description: 'Laminar duct wall condition. Default uniform_T.',
    default: WallCondition.UniformT,
  })
  @IsOptional() @IsEnum(WallCondition) wallCondition?: WallCondition;

  @ApiPropertyOptional({
    enum: HeatedWall,
    description:
      'Annulus: inner (default) or outer. Parallel plates: both (default) or one wall heated.',
  })
  @IsOptional() @IsEnum(HeatedWall) heatedWall?: HeatedWall;
}
