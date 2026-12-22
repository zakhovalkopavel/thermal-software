import { ApiProperty } from '@nestjs/swagger';
import { SolutionMeasurementPointDto } from '../../heat-treatment/dto/solution-measurement-point.dto';

export class SolutionSweepMeasuredSeriesDto {
  @ApiProperty({ type: [SolutionMeasurementPointDto] })
  waterActivity!: SolutionMeasurementPointDto[];

  @ApiProperty({ type: [SolutionMeasurementPointDto] })
  meanIonicActivityCoefficient!: SolutionMeasurementPointDto[];

  @ApiProperty({ type: [SolutionMeasurementPointDto] })
  density!: SolutionMeasurementPointDto[];

  @ApiProperty({ type: [SolutionMeasurementPointDto] })
  viscosity!: SolutionMeasurementPointDto[];

  @ApiProperty({ type: [SolutionMeasurementPointDto] })
  thermalConductivity!: SolutionMeasurementPointDto[];

  @ApiProperty({ type: [SolutionMeasurementPointDto] })
  heatCapacity!: SolutionMeasurementPointDto[];

  @ApiProperty({ type: [SolutionMeasurementPointDto] })
  surfaceTension!: SolutionMeasurementPointDto[];
}
