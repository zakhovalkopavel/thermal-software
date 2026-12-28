import { BadRequestException } from '@nestjs/common';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { TransferSide } from '../../../../src/modules/thermodynamics/enums/transfer-side.enum';
import { TransferSideGeometry } from '../../../../src/modules/thermodynamics/utils/transfer-side-geometry';

describe('TransferSideGeometry', () => {
  it('maps pipe and cavity geometries to internal transfer', () => {
    expect(TransferSideGeometry.of(FlowGeometry.PIPE_CIRCULAR)).toBe(TransferSide.Internal);
    expect(TransferSideGeometry.of(FlowGeometry.VERTICAL_CAVITY)).toBe(TransferSide.Internal);
    expect(TransferSideGeometry.of(FlowGeometry.CONDENSATION_IN_TUBE)).toBe(TransferSide.Internal);
  });

  it('maps plates, pool boiling and jets to external transfer', () => {
    expect(TransferSideGeometry.of(FlowGeometry.FLAT_PLATE)).toBe(TransferSide.External);
    expect(TransferSideGeometry.of(FlowGeometry.POOL_BOILING)).toBe(TransferSide.External);
    expect(TransferSideGeometry.of(FlowGeometry.IMPINGING_JET_SINGLE)).toBe(TransferSide.External);
  });

  it('returns 400 when a supplied transferSide disagrees with the geometry', () => {
    expect(() => TransferSideGeometry.assertMatch(FlowGeometry.PIPE_CIRCULAR, TransferSide.External))
      .toThrow(BadRequestException);
  });

  it('accepts a matching or omitted transferSide', () => {
    expect(() => TransferSideGeometry.assertMatch(FlowGeometry.PIPE_CIRCULAR, TransferSide.Internal)).not.toThrow();
    expect(() => TransferSideGeometry.assertMatch(FlowGeometry.FLAT_PLATE)).not.toThrow();
  });
});
