import renderMathInElement from 'katex/contrib/auto-render';
import { CMS_MATH_DELIMITERS } from '../constants/cms-math.constants';

/** Renders TeX delimiters inside a CMS HTML container (KaTeX auto-render). */
export class CmsMathRenderer {
  static render(element: HTMLElement): void {
    renderMathInElement(element, {
      delimiters: [...CMS_MATH_DELIMITERS],
      throwOnError: false,
      strict: 'ignore',
    });
  }
}
