/** Removes the raw SSR body shell so the SPA (with KaTeX) owns the visible content. */
export class SsrContentRemover {
  static remove(): void {
    document.getElementById('ssr-content')?.remove();
  }
}
