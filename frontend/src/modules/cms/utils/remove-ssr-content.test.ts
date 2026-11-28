import { afterEach, describe, expect, it } from 'vitest';
import { SsrContentRemover } from './remove-ssr-content';

describe('SsrContentRemover', () => {
  afterEach(() => {
    document.getElementById('ssr-content')?.remove();
  });

  it('removes the SSR content element when present', () => {
    const node = document.createElement('div');
    node.id = 'ssr-content';
    node.textContent = '$$C_p = 1$$';
    document.body.appendChild(node);

    SsrContentRemover.remove();

    expect(document.getElementById('ssr-content')).toBeNull();
  });

  it('does nothing when the element is absent', () => {
    expect(() => SsrContentRemover.remove()).not.toThrow();
  });
});
