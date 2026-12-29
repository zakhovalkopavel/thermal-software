import { Injectable } from '@nestjs/common';
import { LeidenfrostInputDto } from '../dto/dimensionless/leidenfrost-input.dto';
import { LeidenfrostResult } from '../types/leidenfrost-result.type';
import { LeidenfrostRequestFromInput } from '../utils/leidenfrost-request-from-input';
import { LeidenfrostGateService } from './leidenfrost-gate.service';

/** Leidenfrost endpoint: the gate, or one forced method. */
@Injectable()
export class LeidenfrostService {
  constructor(private readonly gate: LeidenfrostGateService) {}

  evaluate(dto: LeidenfrostInputDto): LeidenfrostResult {
    return this.gate.evaluate(LeidenfrostRequestFromInput.of(dto));
  }
}
