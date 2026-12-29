import { HTC_UI } from '../constants/htc-ui.constants';
import type { VelocityRange } from '../types/velocity-range.type';

/** Whole slider step of a velocity on a logarithmic scale. Whole steps always pass the browser's range check. */
export function velocityToSliderStep(velocity_m_s: number, { from_m_s, to_m_s }: VelocityRange): number {
  const share = Math.log(velocity_m_s / from_m_s) / Math.log(to_m_s / from_m_s);
  return Math.round(Math.min(Math.max(share, 0), 1) * HTC_UI.velocitySliderSteps);
}
