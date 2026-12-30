import mermaid from 'mermaid';
import { CMS_MERMAID_CLASS } from '../constants/cms-mermaid.constants';

let initialized = false;

/** Renders `<div class="cms-mermaid">…</div>` nodes inside a CMS HTML container. */
export class CmsMermaidRenderer {
  static async render(element: HTMLElement): Promise<void> {
    const nodes = Array.from(element.querySelectorAll<HTMLElement>(`.${CMS_MERMAID_CLASS}`));
    if (nodes.length === 0) {
      return;
    }

    if (!initialized) {
      mermaid.initialize({
        startOnLoad: false,
        // antiscript: allow <sub>/<sup> in node labels; strip scripts.
        securityLevel: 'antiscript',
        theme: 'neutral',
      });
      initialized = true;
    }

    for (let index = 0; index < nodes.length; index += 1) {
      const node = nodes[index];
      if (node.querySelector('svg')) {
        continue;
      }
      const source = (node.textContent ?? '').trim();
      if (!source) {
        continue;
      }
      const id = `cms-mermaid-${index}-${Math.random().toString(36).slice(2, 9)}`;
      try {
        const { svg } = await mermaid.render(id, source);
        node.innerHTML = svg;
        CmsMermaidRenderer.keepNativeSize(node.querySelector('svg'));
      } catch {
        // Leave source text visible when the diagram fails to parse.
      }
    }
  }

  /** Mermaid sets width="100%", which shrinks a tall flowchart until labels vanish. */
  private static keepNativeSize(svg: SVGSVGElement | null): void {
    if (!svg) {
      return;
    }
    const viewBox = svg.getAttribute('viewBox');
    if (!viewBox) {
      return;
    }
    const parts = viewBox.trim().split(/\s+/);
    const width = parts[2];
    const height = parts[3];
    if (width) {
      svg.setAttribute('width', width);
    }
    if (height) {
      svg.setAttribute('height', height);
    }
    svg.style.maxWidth = 'none';
  }
}
