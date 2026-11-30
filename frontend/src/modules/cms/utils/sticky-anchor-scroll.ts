import { STICKY_ANCHOR_SCROLL } from '../constants/sticky-anchor-scroll.constants';

/** Scrolls to an element id, clearing the sticky AppBar so the heading stays visible. */
export class StickyAnchorScroll {
  static toId(anchorId: string): void {
    const target = document.getElementById(anchorId);
    if (!target) {
      return;
    }

    const header = document.querySelector(STICKY_ANCHOR_SCROLL.HEADER_SELECTOR);
    const headerHeight =
      header instanceof HTMLElement ? header.getBoundingClientRect().height : 0;
    const top =
      target.getBoundingClientRect().top +
      window.scrollY -
      headerHeight -
      STICKY_ANCHOR_SCROLL.EXTRA_GAP_PX;

    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }
}
