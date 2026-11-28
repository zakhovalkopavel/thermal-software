import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HtmlContent } from './HtmlContent';

describe('HtmlContent', () => {
  it('renders KaTeX output for TeX delimiters in CMS HTML', async () => {
    render(<HtmlContent html="<p>Mayer: $C_v = C_p - R/M$</p><p>$$\\mathrm{Pr}=\\mu C_p/\\lambda$$</p>" />);

    await waitFor(() => {
      expect(document.querySelector('.katex')).not.toBeNull();
    });
    expect(screen.getByText('Mayer:', { exact: false })).toBeInTheDocument();
    expect(document.querySelectorAll('.katex').length).toBeGreaterThanOrEqual(1);
  });
});
