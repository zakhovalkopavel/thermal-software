import { SsrHtmlDocument } from '../../../../src/modules/ssr/utils/ssr-html-document';

describe('SsrHtmlDocument', () => {
  it('renders title, description and bootstrap payload', () => {
    const html = SsrHtmlDocument.render({
      path: '/about',
      title: 'About — Thermosolver',
      description: 'Developer contact',
      bodyHtml: '<h2>About</h2>',
      bootstrapJson: '{"path":"/about"}',
      assetMode: 'vite-dev',
      gaMeasurementId: 'G-TEST123',
    });

    expect(html).toContain('<title>About — Thermosolver</title>');
    expect(html).toContain('name="description" content="Developer contact"');
    expect(html).toContain(
      '<noscript><div id="ssr-content"><h2>About</h2></div></noscript>',
    );
    expect(html).toContain('id="page-bootstrap">{"path":"/about"}</script>');
    expect(html).toContain('gtag/js?id=G-TEST123');
    expect(html).toContain('/@vite/client');
    expect(html).toContain("font-family: 'Anta'");
    expect(html).toContain('/brand/fonts/Anta-Regular.ttf');
    expect(html).toContain('/brand/app-icon-32.png');
    expect(html).toContain('/favicon.ico');
    expect(html).toContain('/brand/apple-touch-icon.png');
  });

  it('omits gtag when measurement id is empty', () => {
    const html = SsrHtmlDocument.render({
      path: '/',
      title: 'Home',
      description: 'Home',
      bootstrapJson: '{}',
      assetMode: 'vite-dev',
      gaMeasurementId: '',
    });
    expect(html).not.toContain('googletagmanager');
  });
});
