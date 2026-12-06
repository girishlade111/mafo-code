// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { renderMarkdownDocument } from './markdown-renderer';
import { classifyMarkdownImage, classifyMarkdownLink } from './markdown-security';

describe('Markdown rendering, security, and path resolution', () => {
  it('renders GitHub-flavored Markdown syntax accurately', async () => {
    const md = [
      '# Title One',
      '',
      'Paragraph with **bold**, *italic*, ~~strike~~, `inline()`, and \\*escaped\\*.',
      '',
      '- [x] Checked task',
      '- [ ] Pending task',
      '',
      '| Name | Role |',
      '| --- | --- |',
      '| Ada | Engineer |',
      '',
      '> Quoted note',
      '',
      '---',
      '',
      '```js',
      'const x = 1;',
      '```',
    ].join('\n');

    const result = await renderMarkdownDocument(md, { sourcePath: 'README.md' });
    expect(result.html).toContain('<h1 id="title-one">Title One</h1>');
    expect(result.html).toContain('<strong>bold</strong>');
    expect(result.html).toContain('<em>italic</em>');
    expect(result.html).toContain('<del>strike</del>');
    expect(result.html).toContain('<code>inline()</code>');
    expect(result.html).toContain('type="checkbox"');
    expect(result.html).toContain('disabled=""');
    expect(result.html).toContain('<table>');
    expect(result.html).toContain('<blockquote>');
    expect(result.html).toContain('<hr>');
    expect(result.html).toContain('<pre><code');
  });

  it('neutralizes XSS payloads, raw HTML tags, and unsafe protocols', async () => {
    const malicious = [
      '<script>window.__pwn = true;</script>',
      '<img src="x" onerror="alert(1)">',
      '<iframe src="https://evil.example"></iframe>',
      '<svg onload="alert(1)"><circle/></svg>',
      '[bad js](javascript:alert(1))',
      '[bad data](data:text/html,<script>alert(1)</script>)',
      '![bad svg data](data:image/svg+xml,<svg onload="alert(1)"></svg>)',
      '<a href="https://example.com" onclick="alert(1)">link</a>',
    ].join('\n\n');

    const result = await renderMarkdownDocument(malicious, { sourcePath: 'README.md' });
    expect(result.html).not.toContain('<script');
    expect(result.html).not.toContain('<iframe');
    expect(result.html).not.toContain('<svg');
    expect(result.html).not.toMatch(/onerror\s*=/i);
    expect(result.html).not.toMatch(/onload\s*=/i);
    expect(result.html).not.toMatch(/onclick\s*=/i);
    expect(result.html).not.toContain('javascript:');
    expect(result.html).toContain('data-md-unsafe="1"');
    expect(result.unsafeReferences.length).toBeGreaterThanOrEqual(3);
  });

  it('resolves nested relative, space-containing, and escaping Markdown asset paths safely', async () => {
    const nestedMd = [
      '![Logo](../assets/logo.svg)',
      '![Shot](./hero%20photo.png)',
      '[Subdoc](./section.md#overview)',
      '[Site](../about.html)',
      '[Ext](https://example.com)',
    ].join('\n');

    const result = await renderMarkdownDocument(nestedMd, { sourcePath: 'docs/guide.md' });
    expect(result.referencedLocalAssets).toEqual(['assets/logo.svg', 'docs/hero photo.png']);
    expect(result.html).toContain('data-md-asset-path="assets/logo.svg"');
    expect(result.html).toContain('data-md-asset-path="docs/hero photo.png"');
    expect(result.html).toContain('data-md-link-kind="markdown"');
    expect(result.html).toContain('data-md-path="docs/section.md"');
    expect(result.html).toContain('data-md-link-kind="html"');
    expect(result.html).toContain('data-md-path="about.html"');
    expect(result.html).toContain('rel="noopener noreferrer"');

    expect(classifyMarkdownImage('../../escape.png', 'docs/guide.md').kind).toBe('unsafe');
    expect(classifyMarkdownLink('vbscript:msgbox(1)', 'README.md').kind).toBe('unsafe');
  });
});
