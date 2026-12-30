import { HTC_UI } from '../constants/htc-ui.constants';
import type { VelocityRange } from '../types/velocity-range.type';

/** Flow velocity at a slider step, inverse of `velocityToSliderStep`. */
export function sliderStepToVelocity(step: number, { from_m_s, to_m_s }: VelocityRange): number {
  const velocity = from_m_s * (to_m_s / from_m_s) ** (step / HTC_UI.velocitySliderSteps);
  return Number(velocity.toPrecision(HTC_UI.velocitySliderDigits));
}
