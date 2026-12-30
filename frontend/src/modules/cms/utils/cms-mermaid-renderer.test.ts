import { beforeEach, describe, expect, it, vi } from 'vitest';

const mermaidRender = vi.fn(async (_id: string, _source: string) => ({
  svg: '<svg class="mermaid-out" width="100%" viewBox="0 0 640 1200" style="max-width: 640px;"></svg>',
}));
const mermaidInitialize = vi.fn();

vi.mock('mermaid', () => ({
  default: {
    initialize: mermaidInitialize,
    render: mermaidRender,
  },
}));

describe('CmsMermaidRenderer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it('initializes mermaid once and replaces diagram source with SVG', async () => {
    const { CmsMermaidRenderer } = await import('./cms-mermaid-renderer');
    const root = document.createElement('div');
    root.innerHTML = '<div class="cms-mermaid">flowchart TD\n  A --> B</div>';

    await CmsMermaidRenderer.render(root);
    await CmsMermaidRenderer.render(root);

    expect(mermaidInitialize).toHaveBeenCalledTimes(1);
    expect(root.querySelector('.cms-mermaid')?.innerHTML).toContain('mermaid-out');
    const svg = root.querySelector('.cms-mermaid svg');
    expect(svg?.getAttribute('width')).toBe('640');
    expect(svg?.getAttribute('height')).toBe('1200');
  });
});
