import { HtmlSanitizer } from '../../../../src/modules/cms/utils/html-sanitizer';

describe('HtmlSanitizer', () => {
  it('strips scripts from body html', () => {
    const cleaned = HtmlSanitizer.sanitizeBody(
      '<h2>Title</h2><script>alert(1)</script><p>ok</p>',
    );
    expect(cleaned).toContain('<h2>Title</h2>');
    expect(cleaned).toContain('<p>ok</p>');
    expect(cleaned).not.toContain('script');
  });

  it('returns null for empty body', () => {
    expect(HtmlSanitizer.sanitizeBody('   ')).toBeNull();
    expect(HtmlSanitizer.sanitizeBody(null)).toBeNull();
  });

  it('strips all tags for plain text', () => {
    expect(HtmlSanitizer.sanitizePlainText('<b>Hello</b>')).toBe('Hello');
  });

  it('keeps About tab markup used by the CV seed', () => {
    const cleaned = HtmlSanitizer.sanitizeBody(
      '<div class="tabs cms-about-tabs" role="tablist" aria-label="CV sections">' +
        '<button type="button" role="tab" id="tab-experience" aria-controls="panel-experience" aria-selected="true">Experience</button>' +
        '</div>' +
        '<section class="panel cms-about-panel" id="panel-education" role="tabpanel" aria-labelledby="tab-education" hidden>' +
        '<h2>Education</h2></section>',
    );
    expect(cleaned).toContain('role="tablist"');
    expect(cleaned).toContain('<button');
    expect(cleaned).toContain('aria-controls="panel-experience"');
    expect(cleaned).toContain('<section');
    expect(cleaned).toContain('hidden="hidden"');
  });
});
