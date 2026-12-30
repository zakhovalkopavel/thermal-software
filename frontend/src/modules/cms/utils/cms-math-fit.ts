/** KaTeX display math uses `font: normal 1.21em`. */
const KATEX_DISPLAY_FONT_EM = 1.21;

/**
 * Scales a display formula that is wider than its column so the CMS block
 * does not open a horizontal scrollbar.
 */
export class CmsMathFit {
  static fit(root: HTMLElement): void {
    const displays = root.querySelectorAll<HTMLElement>('.katex-display');
    for (const display of displays) {
      CmsMathFit.fitDisplay(display);
    }
  }

  static observe(root: HTMLElement): () => void {
    let cancelled = false;
    const refit = (): void => {
      if (!cancelled) {
        CmsMathFit.fit(root);
      }
    };
    refit();
    const observer = new ResizeObserver(refit);
    observer.observe(root);
    void document.fonts?.ready.then(refit);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }

  private static fitDisplay(display: HTMLElement): void {
    const math = display.querySelector<HTMLElement>(':scope > .katex');
    if (!math) {
      return;
    }
    math.style.fontSize = '';
    const available = display.clientWidth;
    let needed = math.scrollWidth;
    if (available <= 0 || needed <= available) {
      return;
    }
    let fontEm = KATEX_DISPLAY_FONT_EM;
    // A second pass absorbs sub-pixel rounding after the first scale.
    for (let pass = 0; pass < 3 && needed > available; pass += 1) {
      fontEm *= available / needed;
      math.style.fontSize = `${fontEm}em`;
      needed = math.scrollWidth;
    }
  }
}
