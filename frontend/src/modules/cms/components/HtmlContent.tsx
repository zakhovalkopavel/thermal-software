import { Box } from '@mui/material';
import { useLayoutEffect, useRef } from 'react';
import 'katex/dist/katex.min.css';
import { CmsMathRenderer } from '../utils/cms-math-renderer';

type HtmlContentProps = {
  html: string;
};

/**
 * Renders CMS HTML and runs KaTeX in the same layout effect so a later React
 * commit cannot leave raw `$...$` / `$$...$$` visible (SSR info pages, etc.).
 */
export function HtmlContent({ html }: HtmlContentProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    element.innerHTML = html;
    CmsMathRenderer.render(element);
  }, [html]);

  return (
    <Box
      ref={ref}
      className="cms-html-content"
      sx={{
        '& h2': { mt: 3, mb: 1.5 },
        '& h3': { mt: 2, mb: 1 },
        '& p': { mb: 1.5 },
        '& ul, & ol': { pl: 3, mb: 1.5 },
        '& a': { color: 'primary.main' },
        '& table': { width: '100%', borderCollapse: 'collapse', mb: 2 },
        '& th, & td': { border: '1px solid', borderColor: 'divider', p: 1 },
        '& .katex-display': { my: 2, overflow: 'visible' },
        '& .katex-display > .katex': { whiteSpace: 'normal' },
      }}
    />
  );
}
