import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SolidPropertyService } from '../services/solid-property.service';
import { SolidPropertyInputDto } from '../dto/solid/solid-property-input.dto';
import { SolidCpResultDto } from '../dto/solid/solid-cp-result.dto';
import { SolidThermalConductivityResultDto } from '../dto/solid/solid-thermal-conductivity-result.dto';

@ApiTags('thermodynamics')
@Controller('thermodynamics')
export class ThermodynamicsSolidController {
  constructor(private readonly solidProps: SolidPropertyService) {}

  @Post('solid/cp')
  @ApiOperation({
    summary: 'Solid isobaric heat capacity Cp [J/(kg·K)] for a catalogue compound',
  })
  @ApiCreatedResponse({ type: SolidCpResultDto })
  getCp(@Body() dto: SolidPropertyInputDto): SolidCpResultDto {
    return this.solidProps.getCp(dto);
  }

  @Post('solid/thermal-conductivity')
  @ApiOperation({
    summary: 'Solid thermal conductivity λ [W/(m·K)] when a solid λ equation is published',
  })
  @ApiCreatedResponse({ type: SolidThermalConductivityResultDto })
  getThermalConductivity(@Body() dto: SolidPropertyInputDto): SolidThermalConductivityResultDto {
    return this.solidProps.getThermalConductivity(dto);
  }
}
