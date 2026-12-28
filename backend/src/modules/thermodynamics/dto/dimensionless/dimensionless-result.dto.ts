import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CorrelationName } from '../../types/correlation-name.type';
import { FlowRegime } from '../../types/flow-regime.type';
import { TransferSide } from '../../enums/transfer-side.enum';
import { RankedCorrelationDto } from './ranked-correlation.dto';
import { RegimeHintDto } from './regime-hint.dto';
import { FluidizedBedResultDto } from './fluidized-bed-result.dto';

export class DimensionlessResultDto {
  @ApiPropertyOptional() Re?: number;
  @ApiPropertyOptional() Pr?: number;
  @ApiPropertyOptional() Gr?: number;
  @ApiPropertyOptional() Ra?: number;
  @ApiProperty() Nu: number;
  @ApiPropertyOptional() h_W_m2K?: number;
  @ApiProperty() correlation: CorrelationName;
  @ApiProperty({ enum: FlowRegime }) regime: FlowRegime;
  @ApiProperty() isNatural: boolean;
  @ApiPropertyOptional() preferredRequested?: CorrelationName;
  @ApiProperty() preferredUsed: boolean;
  @ApiPropertyOptional() preferredRejectedReason?: string;
  @ApiPropertyOptional() warning?: string;
  @ApiProperty() rangeValid: boolean;
  @ApiPropertyOptional() allCorrelations?: Record<string, { Nu: number; rangeValid: boolean; warning?: string }>;
  @ApiPropertyOptional({ enum: TransferSide }) transferSide?: TransferSide;
  @ApiPropertyOptional({ type: RegimeHintDto }) regimeHint?: RegimeHintDto;
  @ApiPropertyOptional({ type: [RankedCorrelationDto] }) correlations?: RankedCorrelationDto[];
  @ApiPropertyOptional() h_conv_W_m2K?: number;
  @ApiPropertyOptional() h_rad_W_m2K?: number;
  @ApiPropertyOptional() shareConv?: number;
  @ApiPropertyOptional() shareRad?: number;
  @ApiPropertyOptional() meanBeamLength_m?: number;
  @ApiPropertyOptional() radiationSkippedReason?: string;
  @ApiPropertyOptional({ type: FluidizedBedResultDto }) fluidizedBed?: FluidizedBedResultDto;
}

