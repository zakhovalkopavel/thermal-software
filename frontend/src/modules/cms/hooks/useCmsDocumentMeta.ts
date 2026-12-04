import { useEffect } from 'react';
import { DocumentMeta } from '../utils/document-meta';
import type { CmsPage } from '../types/page.type';

type PageMetaFields = Pick<
  CmsPage,
  'path' | 'title' | 'resume' | 'seoTitle' | 'seoDescription'
>;

/** Sync `<title>` / description when CMS page data is available after SPA navigation. */
export function useCmsDocumentMeta(page: PageMetaFields | null | undefined): void {
  useEffect(() => {
    DocumentMeta.applyFromPage(page ?? null);
  }, [
    page?.path,
    page?.seoTitle,
    page?.title,
    page?.seoDescription,
    page?.resume,
  ]);
}
