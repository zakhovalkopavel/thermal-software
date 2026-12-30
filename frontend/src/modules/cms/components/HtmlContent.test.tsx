import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

  it('keeps numbered citation anchors in CMS HTML', () => {
    render(
      <HtmlContent html={'<p>See <a href="#ref-1">[1]</a>.</p><ol><li id="ref-1">Incropera, 2011.</li></ol>'} />,
    );
    expect(screen.getByRole('link', { name: '[1]' })).toHaveAttribute('href', '#ref-1');
    expect(document.getElementById('ref-1')).not.toBeNull();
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

  it('switches About CV panels when a tab is clicked', async () => {
    render(
      <HtmlContent
        html={
          '<div class="tabs cms-about-tabs" role="tablist" aria-label="CV sections">' +
          '<button type="button" role="tab" id="tab-experience" aria-controls="panel-experience" aria-selected="true">Experience</button>' +
          '<button type="button" role="tab" id="tab-education" aria-controls="panel-education" aria-selected="false">Education</button>' +
          '</div>' +
          '<section class="panel cms-about-panel" id="panel-experience" role="tabpanel" aria-labelledby="tab-experience"><p>Exp body</p></section>' +
          '<section class="panel cms-about-panel" id="panel-education" role="tabpanel" aria-labelledby="tab-education" hidden="hidden"><p>Edu body</p></section>'
        }
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Experience' })).toBeInTheDocument();
    });
    expect(document.getElementById('panel-education')?.hidden).toBe(true);

    fireEvent.click(screen.getByRole('tab', { name: 'Education' }));

    expect(document.getElementById('panel-education')?.hidden).toBe(false);
    expect(document.getElementById('panel-experience')?.hidden).toBe(true);
    expect(screen.getByRole('tab', { name: 'Education' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });
});
