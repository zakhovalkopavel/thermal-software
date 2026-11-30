import { afterEach, describe, expect, it, vi } from 'vitest';
import { STICKY_ANCHOR_SCROLL } from '../constants/sticky-anchor-scroll.constants';
import { StickyAnchorScroll } from './sticky-anchor-scroll';

describe('StickyAnchorScroll', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('scrolls so the target clears the sticky AppBar height', () => {
    const header = document.createElement('header');
    header.className = 'MuiAppBar-root';
    header.getBoundingClientRect = () =>
      ({
        height: 80,
        top: 0,
        bottom: 80,
        left: 0,
        right: 0,
        width: 0,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    const target = document.createElement('h3');
    target.id = 'prop-cp';
    target.getBoundingClientRect = () =>
      ({
        height: 24,
        top: 400,
        bottom: 424,
        left: 0,
        right: 0,
        width: 0,
        x: 0,
        y: 400,
        toJSON: () => ({}),
      }) as DOMRect;

    document.body.append(header, target);

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 100 });
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);

    StickyAnchorScroll.toId('prop-cp');

    expect(scrollTo).toHaveBeenCalledWith({
      top: 400 + 100 - 80 - STICKY_ANCHOR_SCROLL.EXTRA_GAP_PX,
      behavior: 'smooth',
    });
  });

  it('no-ops when the anchor is missing', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    StickyAnchorScroll.toId('prop-missing');
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
