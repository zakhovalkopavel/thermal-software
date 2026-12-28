import { BadRequestException } from '@nestjs/common';
import { INTERNAL_TRANSFER_GEOMETRIES } from '../constants/transfer-side.constants';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { TransferSide } from '../enums/transfer-side.enum';

/** Maps a flow geometry to internal or external transfer and rejects mismatches. */
export class TransferSideGeometry {
  static of(geometry: FlowGeometry): TransferSide {
    return (INTERNAL_TRANSFER_GEOMETRIES as readonly FlowGeometry[]).includes(geometry)
      ? TransferSide.Internal
      : TransferSide.External;
  }

  static assertMatch(geometry: FlowGeometry, transferSide?: TransferSide): void {
    if (transferSide === undefined) return;
    const actual = TransferSideGeometry.of(geometry);
    if (actual !== transferSide) {
      throw new BadRequestException(
        `geometry ${geometry} is ${actual} transfer; transferSide ${transferSide} does not match.`,
      );
    }
  }
}
