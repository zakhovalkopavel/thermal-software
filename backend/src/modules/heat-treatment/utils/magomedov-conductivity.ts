/**
 * Magomedov 1998 formula (2). Water conductivity is the printed polynomial.
 * Mass percent, MPa, and K are the units of the paper. The result is W/(m·K).
 *
 * The polynomial constants and A values come from the coefficient dataset.
 */
export class MagomedovConductivity {
  static waterPolynomial(
    temperatureK: number,
    pressureMPa: number,
    components: ReadonlyArray<{ a: number; massPercent: number }>,
    constants: {
      cubicFactor: number;
      pressureTerm: number;
      waterT3: number;
      waterT2: number;
      waterT: number;
      waterConstant: number;
      waterPressureTemperature: number;
    },
  ): number {
    let bracket = 1;
    let massPercentSum = 0;
    for (const component of components) {
      const coefficient = component.a;
      const massPercent = component.massPercent;
      bracket -= coefficient * (massPercent + constants.cubicFactor * massPercent ** 3);
      massPercentSum += massPercent;
    }
    const water = constants.waterT3 * temperatureK ** 3
      + constants.waterT2 * temperatureK ** 2
      + constants.waterT * temperatureK
      + constants.waterConstant
      + constants.waterPressureTemperature * pressureMPa * temperatureK;
    return water * bracket - constants.pressureTerm * pressureMPa * temperatureK * massPercentSum;
  }
}
