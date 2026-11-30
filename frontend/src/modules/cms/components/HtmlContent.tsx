import { Box } from '@mui/material';
import { useLayoutEffect, useRef } from 'react';
import 'katex/dist/katex.min.css';
import { CMS_MERMAID_CLASS } from '../constants/cms-mermaid.constants';
import { CmsDimensionlessUnitAnnotator } from '../utils/cms-dimensionless-unit-annotator';
import { CmsMathRenderer } from '../utils/cms-math-renderer';
import { CmsMermaidRenderer } from '../utils/cms-mermaid-renderer';

type HtmlContentProps = {
  html: string;
};

/**
 * Renders CMS HTML, then KaTeX and Mermaid in the same layout effect so a later
 * React commit cannot leave raw TeX / diagram source visible (SSR info pages).
 */
export function HtmlContent({ html }: HtmlContentProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    element.innerHTML = CmsDimensionlessUnitAnnotator.annotateHtml(html);
    CmsMathRenderer.render(element);
    void CmsMermaidRenderer.render(element);
  }, [html]);

  return (
    <Box
      ref={ref}
      className="cms-html-content"
      sx={{
        '& h2': { mt: 3, mb: 1.5 },
        '& h3': { mt: 2, mb: 1 },
        // Keep prop-* anchors clear of the sticky AppBar on native hash jumps.
        '& [id^="prop-"]': { scrollMarginTop: '5.5rem' },
        '& p': { mb: 1.5 },
        '& ul, & ol': { pl: 3, mb: 1.5 },
        '& a': { color: 'primary.main' },
        '& abbr.cms-dimensionless-unit': {
          textDecoration: 'underline dotted',
          textUnderlineOffset: '0.15em',
          cursor: 'help',
        },
        '& table': { width: '100%', borderCollapse: 'collapse', mb: 2 },
        '& th, & td': { border: '1px solid', borderColor: 'divider', p: 1, verticalAlign: 'top' },
        '& .katex-display': { my: 2, overflow: 'visible' },
        '& .katex-display > .katex': { whiteSpace: 'normal' },
        [`& .${CMS_MERMAID_CLASS}`]: { my: 2, overflowX: 'auto' },
        [`& .${CMS_MERMAID_CLASS} svg`]: { maxWidth: '100%', height: 'auto' },
      }}
    />
  );
}
