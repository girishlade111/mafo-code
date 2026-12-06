// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  buildPreviewDocument,
  buildExportHtml,
  isLocalScriptReference,
  isLocalStylesheetReference,
} from './document-builder';
import type { SourceFiles } from '@/types';

const SOURCES: SourceFiles = {
  html: '<!DOCTYPE html><html><head><link rel="stylesheet" href="style.css"></head><body><h1>Hi</h1><script src="script.js"></script></body></html>',
  css: 'body { color: red; }',
  js: 'console.log("hello");',
};

describe('local reference detection', () => {
  it('treats the three fixed filenames as local', () => {
    expect(isLocalStylesheetReference('style.css')).toBe(true);
    expect(isLocalStylesheetReference('./styles.css')).toBe(true);
    expect(isLocalScriptReference('script.js')).toBe(true);
    expect(isLocalScriptReference('/app.js')).toBe(true);
  });

  it('keeps remote and unrelated references external', () => {
    expect(isLocalStylesheetReference('https://example.com/style.css')).toBe(false);
    expect(isLocalStylesheetReference('//cdn.example.com/style.css')).toBe(false);
    expect(isLocalScriptReference('vendor.js')).toBe(false);
  });
});

describe('buildPreviewDocument', () => {
  it('inlines local CSS and JS exactly once', () => {
    const doc = buildPreviewDocument(SOURCES, { instanceId: 'instance-1', revision: 3 });
    expect(doc).toContain('body { color: red; }');
    expect(doc).toContain('console.log("hello");');
    expect(doc.match(/<style/g)).toHaveLength(1);
    expect(doc).not.toContain('href="style.css"');
    expect(doc).not.toContain('src="script.js"');
    expect(doc).toContain('data-code-compiler="runtime-bridge"');
  });

  it('escapes script terminators inside user JavaScript', () => {
    const doc = buildPreviewDocument(
      { ...SOURCES, js: 'const x = "</script>";' },
      { instanceId: 'instance-2', revision: 0 },
    );
    expect(doc).not.toMatch(/<\/script><script/i);
    expect(doc).toContain('<\\/script');
  });

  it('adds charset and viewport metadata when absent', () => {
    const doc = buildPreviewDocument(SOURCES, { instanceId: 'instance-3', revision: 1 });
    expect(doc).toMatch(/<meta charset="utf-8"/i);
    expect(doc).toMatch(/name="viewport"/i);
  });

  it('produces a standalone exportable document', () => {
    const html = buildExportHtml(SOURCES.html);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('style.css');
  });
});
