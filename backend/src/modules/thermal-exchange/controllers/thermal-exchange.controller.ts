import { Controller, Post, Body } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MultilayerWallService } from '../services/multilayer-wall.service';
import { MultilayerWallInputDto } from '../dto/multilayer-wall-input.dto';
import { MultilayerWallResultDto } from '../dto/multilayer-wall-result.dto';
import { RecuperatorHtcService } from '../services/recuperator-htc.service';
import { RecuperatorHtcInputDto } from '../dto/recuperator-htc-input.dto';
import { RecuperatorHtcTinyResultDto } from '../dto/recuperator-htc-tiny-result.dto';

@ApiTags('thermal-exchange')
@Controller('thermal-exchange')
export class ThermalExchangeController {
  constructor(
    private readonly multilayerWallService: MultilayerWallService,
    private readonly recuperatorHtc: RecuperatorHtcService,
  ) {}

  @Post('multilayer-wall')
  @ApiOperation({
    summary: 'Heat flux and temperature profile through a multilayer furnace wall',
    description:
      'Brent root finding on the inner surface temperature so that inner and outer heat ' +
      'fluxes balance. Supports flat, cylindrical and spherical geometries. ' +
      'Layers are listed inside → outside; each may be a refractory or metal material. ' +
      'Returns the finite-difference temperature profile with λ evaluated at local T.',
  })
  @ApiBody({
    type: MultilayerWallInputDto,
    examples: {
      chamotteFlatWall: {
        summary: 'Flat furnace wall — 200 mm chamotte + 100 mm lightweight insulation',
        value: {
          geometry: 'flat',
          a_m: 0.5,
          b_m: 2.0,
          layers: [
            { material: 'chamotte_solid', thicknessMm: 200 },
            { material: 'chamotte_600',   thicknessMm: 100 },
          ],
          w_ms: 4,
          composition: { N2: 0.72, O2: 0.02, CO2: 0.13, CO: 0, H2O: 0.13, H2: 0 },
          mPerSecond_kgs: 0.5,
          tFlame_K: 1473,
          tAmbient_K: 293,
          innerEmissivity: 0.85,
        },
      },
      steelCylindricalShell: {
        summary: 'Cylindrical furnace shell — mild steel + basalt fibre insulation',
        value: {
          geometry: 'cylinder',
          a_m: 0.6,
          b_m: 3.0,
          layers: [
            { material: 'mild_steel',       thicknessMm: 10 },
            { material: 'basalt_fiber_mat', thicknessMm: 80 },
          ],
          w_ms: 3,
          composition: { N2: 0.72, O2: 0.02, CO2: 0.13, CO: 0, H2O: 0.13, H2: 0 },
          mPerSecond_kgs: 0.3,
          tFlame_K: 1200,
          tAmbient_K: 293,
          innerEmissivity: 0.6,
        },
      },
    },
  })
  @ApiCreatedResponse({ type: MultilayerWallResultDto })
  calculateWall(@Body() dto: MultilayerWallInputDto): MultilayerWallResultDto {
    return this.multilayerWallService.calculate(dto);
  }

  @Post('recuperator-htc')
  @ApiOperation({
    summary: 'Overall recuperator HTC [W/(m²·K)] — tiny point',
    description: 'Returns `{ alphaOverall_Wm2K }` only. Internal calculate keeps the rich side pack.',
  })
  @ApiBody({
    type: RecuperatorHtcInputDto,
    examples: {
      counterflow: {
        summary: 'Counter-flow section, smoke 800 °C, air 200 °C',
        value: {
          tSmoke_K: 1073,
          wSmoke_ms: 8,
          smokeComposition: { N2: 0.72, O2: 0.02, CO2: 0.13, CO: 0, H2O: 0.13, H2: 0 },
          dSmoke_m: 0.05,
          lSmoke_m: 0.2,
          rayLengthSmoke_m: 0.05,
          smokeEmissivity: 0.8,
          tAir_K: 473,
          wAir_ms: 10,
          dAir_m: 0.04,
          lAir_m: 0.18,
          rayLengthAir_m: 0.04,
          airEmissivity: 0.8,
          wallThickness_m: 0.005,
          wallLambda_WmK: 45,
          length_m: 2,
        },
      },
    },
  })
  @ApiCreatedResponse({ type: RecuperatorHtcTinyResultDto })
  recuperatorHtcTiny(@Body() dto: RecuperatorHtcInputDto): RecuperatorHtcTinyResultDto {
    return this.recuperatorHtc.alphaOverall(dto);
  }
}
