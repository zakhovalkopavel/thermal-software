/** Inputs for one server-rendered HTML shell. */
export type SsrDocumentInput = {
  path: string;
  title: string;
  description: string;
  keywords?: string | null;
  ogImageUrl?: string | null;
  canonicalPath?: string | null;
  bodyHtml?: string | null;
  gaMeasurementId?: string;
  siteName?: string;
  bootstrapJson: string;
  assetMode: 'vite-dev' | 'static';
  staticScripts?: string[];
  staticStyles?: string[];
};
