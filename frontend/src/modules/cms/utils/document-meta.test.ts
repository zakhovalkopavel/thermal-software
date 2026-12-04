import { afterEach, describe, expect, it } from 'vitest';
import { DocumentMeta } from './document-meta';

describe('DocumentMeta', () => {
  afterEach(() => {
    document.title = '';
    document.head.querySelectorAll('meta[name="description"], meta[property="og:title"], meta[property="og:description"], link[rel="canonical"]').forEach((node) => {
      node.remove();
    });
  });

  it('sets title and description from page SEO fields', () => {
    DocumentMeta.applyFromPage({
      path: '/about',
      seoTitle: 'About — Thermosolver',
      title: 'About',
      seoDescription: 'Developer profile',
      resume: '',
    });

    expect(document.title).toBe('About — Thermosolver');
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      'Developer profile',
    );
    expect(document.head.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(
      'About — Thermosolver',
    );
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('/about');
  });

  it('falls back to title and resume when SEO fields are empty', () => {
    DocumentMeta.applyFromPage({
      path: '/backstory',
      title: 'Project backstory',
      resume: 'Origin story',
    });

    expect(document.title).toBe('Project backstory');
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      'Origin story',
    );
  });
});
