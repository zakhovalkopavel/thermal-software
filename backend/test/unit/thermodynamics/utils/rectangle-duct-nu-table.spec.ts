import { DuctLaminarNusselt } from '../../../../src/modules/thermodynamics/utils/duct-laminar-nusselt';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { HeatedWall } from '../../../../src/modules/thermodynamics/enums/heated-wall.enum';
import { WallCondition } from '../../../../src/modules/thermodynamics/enums/wall-condition.enum';
import { RECTANGLE_DUCT_NU_CHECK } from '../constants/rectangle-duct-nu-check.constants';
import { RECTANGLE_DUCT_NU_TABLE } from '../data/rectangle-duct-nu-table.data';
import type { RectangleDuctNuRow } from '../types/rectangle-duct-nu-row.type';

describe('rectangle duct Nu tables', () => {
  it('keeps four-wall Table 5.30 and Table 5.31 inside the polynomial band', () => {
    for (const row of RECTANGLE_DUCT_NU_TABLE.table530FourWall) {
      RectangleDuctNuTableCheck.row(row, true);
    }
    for (const row of RECTANGLE_DUCT_NU_TABLE.table531FourWall) {
      RectangleDuctNuTableCheck.row(row, false);
    }
  });

  it('matches the parallel-plate limits printed in Table 5.30', () => {
    for (const row of RECTANGLE_DUCT_NU_TABLE.table530FourWall) {
      if (row.aspect !== 0 && row.aspect !== null) continue;
      expect(RectangleDuctNuTableCheck.plates(undefined, undefined)).toBe(row.nuT);
      expect(RectangleDuctNuTableCheck.plates(WallCondition.UniformQ, undefined)).toBe(row.nuH1);
    }
    for (const row of RECTANGLE_DUCT_NU_TABLE.table530OneWallPlates) {
      expect(RectangleDuctNuTableCheck.plates(undefined, HeatedWall.One)).toBe(row.nuT);
      expect(RectangleDuctNuTableCheck.plates(WallCondition.UniformQ, HeatedWall.One)).toBe(row.nuH1);
    }
  });
});

/** Reads printed rows and evaluates the laminar duct Nu. */
class RectangleDuctNuTableCheck {
  static row(row: RectangleDuctNuRow, exactPlate: boolean): void {
    if (row.nuT !== undefined) {
      RectangleDuctNuTableCheck.expectNu(row, row.nuT, undefined, RECTANGLE_DUCT_NU_CHECK.nuTAbs, exactPlate);
    }
    if (row.nuH1 !== undefined) {
      RectangleDuctNuTableCheck.expectNu(
        row, row.nuH1, WallCondition.UniformQ, RECTANGLE_DUCT_NU_CHECK.nuH1Abs, exactPlate,
      );
    }
  }

  static plates(wall: WallCondition | undefined, heated: HeatedWall | undefined): number {
    return DuctLaminarNusselt.evaluate(
      FlowGeometry.PARALLEL_PLATES, { a: 0.2, b: 0.01 }, wall, heated,
    ).Nu;
  }

  private static expectNu(
    row: RectangleDuctNuRow,
    printed: number,
    wall: WallCondition | undefined,
    band: number,
    exactPlate: boolean,
  ): void {
    const code = RectangleDuctNuTableCheck.code(row.aspect, wall);
    if (exactPlate && (row.aspect === 0 || row.aspect === null)) {
      expect(code).toBe(printed);
      return;
    }
    expect(Math.abs(code - printed)).toBeLessThanOrEqual(band);
  }

  private static code(aspect: number | null, wall: WallCondition | undefined): number {
    if (aspect === null || aspect === 0) {
      return RectangleDuctNuTableCheck.plates(wall, undefined);
    }
    if (aspect === 1) {
      return DuctLaminarNusselt.evaluate(FlowGeometry.DUCT_SQUARE, { a: 0.02 }, wall, undefined).Nu;
    }
    return DuctLaminarNusselt.evaluate(
      FlowGeometry.DUCT_RECTANGULAR,
      { a: Math.min(aspect, 1), b: Math.max(aspect, 1) },
      wall,
      undefined,
    ).Nu;
  }
}
