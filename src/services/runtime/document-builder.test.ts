// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  buildPreviewDocument,
  buildExportHtml,
  composePreviewDocument,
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

describe('composePreviewDocument with JSX and TypeScript scripts', () => {
  it('transpiles a TSX script before inlining it into the preview', () => {
    const htmlFile = {
      id: 'html-1',
      name: 'index.html',
      path: 'index.html',
      language: 'html' as const,
      content:
        '<!DOCTYPE html><html><head></head><body><div id="root"></div><script src="app.tsx"></script></body></html>',
      revision: 1,
      createdAt: 1,
      updatedAt: 1,
    };
    const tsxFile = {
      id: 'tsx-1',
      name: 'app.tsx',
      path: 'app.tsx',
      language: 'tsx' as const,
      content:
        'const App = (props: { name: string }) => <h1>{props.name}</h1>;\nconsole.log(App);',
      revision: 1,
      createdAt: 1,
      updatedAt: 1,
    };
    const workspace = {
      id: 'ws-1',
      schemaVersion: 3,
      files: { 'html-1': htmlFile, 'tsx-1': tsxFile },
      fileOrder: ['html-1', 'tsx-1'],
      activeFileId: 'html-1',
      entryFileId: 'html-1',
      activeWebsitePageId: 'html-1',
      updatedAt: 1,
    };
    const composed = composePreviewDocument({
      workspace,
      pageFile: htmlFile,
      assets: {},
      instanceId: 'inst-1',
      revision: 1,
    });
    expect(composed.missingResources).toEqual([]);
    expect(composed.scriptFileIds).toContain('tsx-1');
    expect(composed.html).toContain('React.createElement');
    expect(composed.html).not.toContain(': string');
  });
});
