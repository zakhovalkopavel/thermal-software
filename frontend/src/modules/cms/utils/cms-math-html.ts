import { CMS_MATH_DELIMITERS } from '../constants/cms-math.constants';

/**
 * Escapes `<` inside TeX delimiters so `innerHTML` does not treat
 * `$h_{\mathrm{rad}}<h_{\mathrm{conv}}$` as an HTML tag.
 */
export class CmsMathHtml {
  static escapeMarkup(html: string): string {
    let out = '';
    let index = 0;
    while (index < html.length) {
      const delimiter = CmsMathHtml.openDelimiter(html, index);
      if (!delimiter) {
        out += html[index];
        index += 1;
        continue;
      }
      const bodyStart = index + delimiter.left.length;
      const close = html.indexOf(delimiter.right, bodyStart);
      if (close < 0) {
        out += html.slice(index);
        break;
      }
      const body = CmsMathHtml.escapeComparisons(html.slice(bodyStart, close));
      out += delimiter.left + body + delimiter.right;
      index = close + delimiter.right.length;
    }
    return out;
  }

  private static escapeComparisons(body: string): string {
    // Keep real tags such as <a> or <em>; escape a TeX comparison such as <h or <P.
    return body.replace(/<(?!\/?[A-Za-z][A-Za-z0-9]*(?:\s|\/?>))/g, '&lt;');
  }

  private static openDelimiter(
    html: string,
    index: number,
  ): (typeof CMS_MATH_DELIMITERS)[number] | null {
    for (const delimiter of CMS_MATH_DELIMITERS) {
      if (html.startsWith(delimiter.left, index)) {
        return delimiter;
      }
    }
    return null;
  }
}
