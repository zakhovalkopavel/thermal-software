import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HtmlContent } from './HtmlContent';

vi.mock('../utils/cms-mermaid-renderer', () => ({
  CmsMermaidRenderer: {
    render: vi.fn(async (element: HTMLElement) => {
      element.querySelectorAll('.cms-mermaid').forEach((node) => {
        node.innerHTML = '<svg data-testid="mermaid-svg"></svg>';
      });
    }),
  },
}));

describe('HtmlContent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders KaTeX output for TeX delimiters in CMS HTML', async () => {
    render(<HtmlContent html="<p>Mayer: $C_v = C_p - R/M$</p><p>$$\\mathrm{Pr}=\\mu C_p/\\lambda$$</p>" />);

    await waitFor(() => {
      expect(document.querySelector('.katex')).not.toBeNull();
    });
    expect(screen.getByText('Mayer:', { exact: false })).toBeInTheDocument();
    expect(document.querySelectorAll('.katex').length).toBeGreaterThanOrEqual(1);
  });

  it('renders Mermaid diagrams inside cms-mermaid containers', async () => {
    render(
      <HtmlContent html={'<div class="cms-mermaid">flowchart TD\n  A[Start] --> B[End]</div>'} />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('mermaid-svg')).toBeInTheDocument();
    });
  });
});
