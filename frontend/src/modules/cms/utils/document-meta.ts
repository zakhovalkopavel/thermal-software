import { DOCUMENT_META } from '../constants/document-meta.constants';

type DocumentMetaInput = {
  title?: string | null;
  description?: string | null;
  canonicalPath?: string | null;
};

type PageLike = {
  seoTitle?: string | null;
  title?: string | null;
  seoDescription?: string | null;
  resume?: string | null;
  path?: string | null;
};

/**
 * Updates document head fields on client-side navigations (SSR sets them once).
 */
export class DocumentMeta {
  static applyFromPage(page: PageLike | null | undefined): void {
    if (!page) {
      return;
    }
    this.apply({
      title: page.seoTitle || page.title,
      description: page.seoDescription || (page.resume ?? '').replace(/<[^>]*>/g, ''),
      canonicalPath: page.path,
    });
  }

  static apply(input: DocumentMetaInput): void {
    if (typeof document === 'undefined') {
      return;
    }
    const title = (input.title || '').trim() || DOCUMENT_META.DEFAULT_TITLE;
    const description =
      (input.description || '').trim() || DOCUMENT_META.DEFAULT_DESCRIPTION;

    document.title = title;
    this.setMetaContent('meta[name="description"]', description, {
      name: 'description',
    });
    this.setMetaContent('meta[property="og:title"]', title, {
      property: 'og:title',
    });
    this.setMetaContent('meta[property="og:description"]', description, {
      property: 'og:description',
    });

    if (input.canonicalPath) {
      this.setCanonical(input.canonicalPath);
    }
  }

  private static setMetaContent(
    selector: string,
    content: string,
    createAttrs: { name?: string; property?: string },
  ): void {
    let element = document.head.querySelector(selector);
    if (!element) {
      element = document.createElement('meta');
      if (createAttrs.name) {
        element.setAttribute('name', createAttrs.name);
      }
      if (createAttrs.property) {
        element.setAttribute('property', createAttrs.property);
      }
      document.head.appendChild(element);
    }
    element.setAttribute('content', content);
  }

  private static setCanonical(path: string): void {
    const href = path.startsWith('/') ? path : `/${path}`;
    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }
}
