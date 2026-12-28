import { Injectable } from '@nestjs/common';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { GAS_RADIATION_HTC } from '../constants/gas-radiation-htc.constants';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { BodyGeometry } from '../enums/body-geometry.enum';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { SurfaceMaterialKind } from '../enums/surface-material-kind.enum';
import { TransferSide } from '../enums/transfer-side.enum';
import { GasRadiationSplit } from '../types/gas-radiation-split.type';
import { BodyGeometryHelper } from '../utils/body-geometry';
import { DuctMeanBeamLength } from '../utils/duct-mean-beam-length';
import { GasRadiatingFractions } from '../utils/gas-radiating-fractions';
import { TransferSideGeometry } from '../utils/transfer-side-geometry';
import { MetalThermalService } from '../../metals/services/metal-thermal.service';
import { RefractoryThermalService } from '../../refractory/services/catalog/refractory-thermal.service';
import { RefractoryThermalMaterial } from '../../refractory/enums/refractory-thermal-material.enum';
import { RadiationService } from './radiation.service';

/** Adds gas radiative HTC to convection h when H2O / CO2, emissivity and L are available. */
@Injectable()
export class HtcGasRadiationService {
  constructor(
    private readonly radiation: RadiationService,
    private readonly metals: MetalThermalService,
    private readonly refractories: RefractoryThermalService,
  ) {}

  split(dto: DimensionlessInputDto, hConv: number): GasRadiationSplit | undefined {
    if (dto.phase === FluidPhase.Liquid) return undefined;
    const { xH2O, xCO2 } = GasRadiatingFractions.of(dto);
    if (!(xH2O > 0) && !(xCO2 > 0)) {
      return {
        h_conv_W_m2K: hConv,
        h_W_m2K: hConv,
        radiationSkippedReason: GAS_RADIATION_HTC.skipNonRadiating,
      };
    }
    const Ts = dto.T_surface_K;
    if (Ts === undefined) {
      return {
        h_conv_W_m2K: hConv,
        h_W_m2K: hConv,
        radiationSkippedReason: GAS_RADIATION_HTC.skipMissingSurfaceTemperature,
      };
    }
    const emissivity = this.emissivity(dto, Ts);
    if (emissivity === undefined) {
      return {
        h_conv_W_m2K: hConv,
        h_W_m2K: hConv,
        radiationSkippedReason: GAS_RADIATION_HTC.skipMissingEmissivity,
      };
    }
    const L = this.meanBeamLength(dto);
    if (!(L > 0)) {
      return {
        h_conv_W_m2K: hConv,
        h_W_m2K: hConv,
        radiationSkippedReason: GAS_RADIATION_HTC.skipMissingBeamLength,
      };
    }
    const P_Pa = dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA;
    const pAtm = P_Pa / STANDARD_CONDITIONS.PRESSURE_PA;
    const Tgas = dto.T_fluid_K ?? STANDARD_CONDITIONS.TEMPERATURE_K;
    const hRad = this.radiation.gasRadiationHTC(Tgas, Ts, emissivity, xH2O * pAtm, xCO2 * pAtm, L);
    const h = this.radiation.totalGasHTC(hConv, Tgas, Ts, emissivity, xH2O * pAtm, xCO2 * pAtm, L);
    const shareConv = h !== 0 ? hConv / h : 1;
    const shareRad = h !== 0 ? hRad / h : 0;
    return {
      h_conv_W_m2K: hConv,
      h_rad_W_m2K: hRad,
      h_W_m2K: h,
      shareConv,
      shareRad,
      meanBeamLength_m: L,
    };
  }

  meanBeamLength(dto: DimensionlessInputDto): number {
    const side = dto.transferSide ?? TransferSideGeometry.of(dto.geometry);
    if (side === TransferSide.Internal) {
      return DuctMeanBeamLength.of(dto.geometry, (dto.dimensions ?? {}) as GeometryDimsDto);
    }
    const enclosure = dto.gasRadiation;
    if (!enclosure) return 0;
    if (enclosure.volume_m3 !== undefined && enclosure.area_m2 !== undefined
      && enclosure.volume_m3 > 0 && enclosure.area_m2 > 0) {
      return GAS_RADIATION_HTC.hottelVolumeAreaFactor * enclosure.volume_m3 / enclosure.area_m2;
    }
    if (enclosure.bodyGeometry && enclosure.dimensions) {
      return BodyGeometryHelper.meanBeamLength(
        enclosure.bodyGeometry as BodyGeometry,
        enclosure.dimensions,
      );
    }
    return 0;
  }

  private emissivity(dto: DimensionlessInputDto, T_K: number): number | undefined {
    if (dto.surface?.emissivity !== undefined) return dto.surface.emissivity;
    const material = dto.surface?.surfaceMaterial;
    const kind = dto.surface?.surfaceMaterialKind;
    if (!material || !kind) return undefined;
    try {
      if (kind === SurfaceMaterialKind.Metal) return this.metals.emissivity(material, T_K);
      return this.refractories.emissivity(material as RefractoryThermalMaterial, T_K);
    } catch {
      return undefined;
    }
  }
}
