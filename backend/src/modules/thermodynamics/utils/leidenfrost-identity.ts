import { LEIDENFROST } from '../constants/leidenfrost.constants';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { LeidenfrostLiquidKind } from '../enums/leidenfrost-liquid-kind.enum';
import { LeidenfrostWallClass } from '../enums/leidenfrost-wall-class.enum';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { HtcBoilingTemperature } from './htc-boiling-temperature';

/** Identity helpers for the Leidenfrost gate. */
export class LeidenfrostIdentity {
  static catalogueId(request: LeidenfrostRequest): string | undefined {
    if (request.compoundId) return request.compoundId;
    return HtcBoilingTemperature.catalogueId({
      compoundId: request.compoundId,
      fluid: request.fluid,
    } as DimensionlessInputDto);
  }

  static liquidKind(request: LeidenfrostRequest): LeidenfrostLiquidKind {
    if (request.liquidKind) return request.liquidKind;
    return LeidenfrostLiquidKind.Pure;
  }

  static isCryogen(compoundId: string | undefined): boolean {
    return Boolean(compoundId && (LEIDENFROST.cryogenIds as readonly string[]).includes(compoundId));
  }

  static wallClass(request: LeidenfrostRequest): LeidenfrostWallClass {
    if (request.wallClass) return request.wallClass;
    const id = (request.wallCompoundId ?? '').toLowerCase();
    if (id.includes('zircaloy')) return LeidenfrostWallClass.Zircaloy;
    if (id.includes('stainless') || (LEIDENFROST.stainlessWallIds as readonly string[]).includes(id)) {
      return LeidenfrostWallClass.Stainless;
    }
    if (id.includes('carbon-steel') || (LEIDENFROST.carbonSteelWallIds as readonly string[]).includes(id)
      || LEIDENFROST.carbonSteelWallPattern.test(id)) {
      return LeidenfrostWallClass.CarbonSteel;
    }
    if (id === 'copper') return LeidenfrostWallClass.Copper;
    return LeidenfrostWallClass.Other;
  }

  static isSteel(request: LeidenfrostRequest): boolean {
    const wall = LeidenfrostIdentity.wallClass(request);
    return wall === LeidenfrostWallClass.Stainless || wall === LeidenfrostWallClass.CarbonSteel;
  }

  static isPipe(geometry: FlowGeometry | undefined): boolean {
    return geometry === FlowGeometry.PIPE_CIRCULAR
      || geometry === FlowGeometry.FLOW_BOILING_IN_TUBE
      || geometry === FlowGeometry.PIPE_ANNULUS
      || geometry === FlowGeometry.MIXED_PIPE_VERTICAL;
  }

  static isVerticalCylinder(geometry: FlowGeometry | undefined): boolean {
    return geometry === FlowGeometry.VERTICAL_CYLINDER;
  }

  static fluidKey(compoundId: string | undefined): string {
    return (compoundId ?? '').toLowerCase();
  }

  static isHenryFluid(compoundId: string | undefined): boolean {
    return (LEIDENFROST.henryFluidIds as readonly string[]).includes(
      LeidenfrostIdentity.fluidKey(compoundId),
    );
  }

  static isAhmadFluid(compoundId: string | undefined): boolean {
    return (LEIDENFROST.ahmadFluidIds as readonly string[]).includes(
      LeidenfrostIdentity.fluidKey(compoundId),
    );
  }

  static isWater(compoundId: string | undefined): boolean {
    return LeidenfrostIdentity.fluidKey(compoundId) === 'water';
  }
}
