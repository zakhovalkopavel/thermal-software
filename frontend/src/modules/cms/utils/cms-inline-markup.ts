import type { ReactNode } from 'react';
import { createElement, Fragment } from 'react';

type MarkupSegment =
  | { kind: 'text'; value: string }
  | { kind: 'sub'; value: string }
  | { kind: 'sup'; value: string };

/** Safe `<sub>` / `<sup>` only — for CMS resume lines (no other HTML). */
const TAG = /<(sub|sup)>(.*?)<\/\1>/gi;

/**
 * Renders CMS plain text that may include `&lt;sub&gt;` / `&lt;sup&gt;` markup
 * (or already-decoded `<sub>` / `<sup>`) without allowing arbitrary HTML.
 */
export class CmsInlineMarkup {
  static render(text: string): ReactNode {
    const segments = CmsInlineMarkup.split(text);
    if (segments.length === 1 && segments[0].kind === 'text') {
      return segments[0].value;
    }
    return createElement(
      Fragment,
      null,
      ...segments.map((segment, index) => {
        if (segment.kind === 'text') {
          return segment.value;
        }
        return createElement(segment.kind, { key: `${segment.kind}-${index}` }, segment.value);
      }),
    );
  }

  static split(text: string): MarkupSegment[] {
    if (!text) {
      return [];
    }
    const segments: MarkupSegment[] = [];
    let cursor = 0;
    const pattern = new RegExp(TAG.source, 'gi');
    let match = pattern.exec(text);
    while (match) {
      if (match.index > cursor) {
        segments.push({ kind: 'text', value: text.slice(cursor, match.index) });
      }
      const tag = match[1].toLowerCase() as 'sub' | 'sup';
      segments.push({ kind: tag, value: match[2] });
      cursor = match.index + match[0].length;
      match = pattern.exec(text);
    }
    if (cursor < text.length) {
      segments.push({ kind: 'text', value: text.slice(cursor) });
    }
    return segments;
  }
}
