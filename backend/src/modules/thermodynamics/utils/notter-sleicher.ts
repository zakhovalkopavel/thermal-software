import { NOTTER_SLEICHER as C } from '../constants/notter-sleicher.constants';
import { WallCondition } from '../enums/wall-condition.enum';

/** Notter–Sleicher liquid-metal pipe Nu. Stateless. */
export class NotterSleicher {
  static nusselt(re: number, pr: number, wall: WallCondition | undefined): number {
    if (!(pr > C.prMin && pr < C.prMax) || !(re > C.reMin && re < C.reMax)) {
      throw new Error('notter_sleicher needs 0.004 < Pr < 0.1 and 10^4 < Re < 10^6.');
    }
    const group = Math.pow(re, C.reExp) * Math.pow(pr, C.prExp);
    if (wall === WallCondition.UniformQ) return C.nuH0 + C.nuHCoeff * group;
    return C.nuT0 + C.nuTCoeff * group;
  }
}
