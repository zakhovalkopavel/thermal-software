import { describe, expect, it } from 'vitest';
import { HTC_UI } from '../constants/htc-ui.constants';
import { sliderStepToVelocity } from './slider-step-to-velocity.mapper';
import { velocityToSliderStep } from './velocity-to-slider-step.mapper';

const RANGES = [
  { from_m_s: 0.501, to_m_s: 10.1 },
  { from_m_s: 3.79, to_m_s: 30.7 },
  { from_m_s: 0.00743, to_m_s: 3.77 },
];

describe('htc › velocity slider steps', () => {
  it('reaches both ends of the range exactly', () => {
    for (const range of RANGES) {
      expect(velocityToSliderStep(range.from_m_s, range)).toBe(0);
      expect(velocityToSliderStep(range.to_m_s, range)).toBe(HTC_UI.velocitySliderSteps);
      expect(sliderStepToVelocity(0, range)).toBe(range.from_m_s);
      expect(sliderStepToVelocity(HTC_UI.velocitySliderSteps, range)).toBe(range.to_m_s);
    }
  });

  it('returns every step to itself, so the handle never sticks', () => {
    for (const range of RANGES) {
      for (let step = 0; step <= HTC_UI.velocitySliderSteps; step += 1) {
        expect(velocityToSliderStep(sliderStepToVelocity(step, range), range)).toBe(step);
      }
    }
  });
});
