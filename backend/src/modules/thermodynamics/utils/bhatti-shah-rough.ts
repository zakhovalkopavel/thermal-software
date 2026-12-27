import { BHATTI_SHAH_ROUGH as C } from '../constants/bhatti-shah-rough.constants';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';

/** Fully rough sand-grain pipe Nu. Stateless. */
export class BhattiShahRough {
  static nusselt(re: number, pr: number, dims: GeometryDimsDto): number {
    const diameter = 2 * (dims.a ?? 0);
    const roughness = dims.e ?? 0;
    if (!(diameter > 0) || !(roughness > 0)) {
      throw new Error('bhatti_shah_rough needs pipe radius a and roughness e.');
    }
    const eOverD = roughness / diameter;
    if (!(pr > C.prMin && pr < C.prMax) || !(re > C.reMin)
      || !(eOverD > C.eOverDMin && eOverD < C.eOverDMax)) {
      throw new Error('bhatti_shah_rough needs 0.5 < Pr < 10, Re > 10^4 and 0.002 < e/D < 0.05.');
    }
    const radius = diameter / 2;
    const invSqrtF = C.nikuradseA - C.nikuradseB * Math.log(roughness / radius);
    const fFanning = 1 / (invSqrtF * invSqrtF);
    const reRough = eOverD * re * Math.sqrt(fFanning / 2);
    return (re * pr * (fFanning / 2))
      / (1 + Math.sqrt(fFanning / 2) * (C.reFactor * Math.pow(reRough, C.reExp) * Math.pow(pr, C.prExp07) - C.offset));
  }
}
