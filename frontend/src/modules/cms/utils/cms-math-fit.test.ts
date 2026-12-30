import { describe, expect, it } from 'vitest';
import { CmsMathFit } from './cms-math-fit';

describe('CmsMathFit', () => {
  it('shrinks a display formula that is wider than its column', () => {
    const root = document.createElement('div');
    root.innerHTML = '<div class="katex-display"><span class="katex"></span></div>';
    const display = root.querySelector('.katex-display') as HTMLElement;
    const math = root.querySelector('.katex') as HTMLElement;
    Object.defineProperty(display, 'clientWidth', { value: 200 });
    Object.defineProperty(math, 'scrollWidth', {
      configurable: true,
      get: () => (math.style.fontSize ? 200 : 250),
    });

    CmsMathFit.fit(root);

    expect(math.style.fontSize).toBe(`${1.21 * (200 / 250)}em`);
  });

  it('leaves a display formula that already fits the column unscaled', () => {
    const root = document.createElement('div');
    root.innerHTML = '<div class="katex-display"><span class="katex"></span></div>';
    const display = root.querySelector('.katex-display') as HTMLElement;
    const math = root.querySelector('.katex') as HTMLElement;
    Object.defineProperty(display, 'clientWidth', { value: 400 });
    Object.defineProperty(math, 'scrollWidth', { value: 250 });

    CmsMathFit.fit(root);

    expect(math.style.fontSize).toBe('');
  });
});
