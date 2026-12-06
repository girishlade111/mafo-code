// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { classifyRuntimeError } from './error-classification';
import {
  collectWorkspaceReferencedAssets,
  composePreviewDocument,
} from './document-builder';
import { parseRuntimeMessage } from './bridge-validation';
import { createProjectFile, repairWorkspace } from '@/services/project/virtual-filesystem';

describe('runtime error source classification', () => {
  const html = createProjectFile('index.html', '<h1>Hi</h1><script src="assets/main.js"></script>');
  const mainJs = createProjectFile('assets/main.js', 'console.log(1);');
  const pwaJs = createProjectFile('assets/pwa.js', 'navigator.serviceWorker.register("/sw.js");');
  const files = {
    [html.id]: html,
    [mainJs.id]: mainJs,
    [pwaJs.id]: pwaJs,
  };

  it('classifies chrome-extension stack traces as browser-extension without attributing to assets/main.js', () => {
    const classified = classifyRuntimeError({
      message:
        "SecurityError: Failed to read the 'serviceWorker' property from 'Navigator': Service worker is disabled because the context is sandboxed and lacks the 'allow-same-origin' flag.",
      filename: 'chrome-extension://abcdef123456/content-main/all.iife.js',
      lineno: 1,
      colno: 95484,
      stack:
        'SecurityError: Failed to read...\n    at chrome-extension://abcdef123456/content-main/all.iife.js:1:95484',
      files,
      activePageId: html.id,
    });

    expect(classified.category).toBe('browser-extension');
    expect(classified.fileId).toBeNull();
    expect(classified.severity).toBe('warning');
    expect(classified.fatalToPreview).toBe(false);
    expect(classified.detail).toContain('chrome-extension://abcdef123456/content-main/all.iife.js');
  });

  it('classifies moz-extension and safari-web-extension stack errors without attributing to project files', () => {
    const moz = classifyRuntimeError({
      message: 'TypeError: x is null',
      filename: '',
      stack: 'at init (moz-extension://1234-5678/inject.js:42:9)',
      files,
      activePageId: html.id,
    });
    expect(moz.category).toBe('browser-extension');
    expect(moz.fileId).toBeNull();
    expect(moz.line).toBe(42);
    expect(moz.column).toBe(9);
  });

  it('keeps genuine user-authored PWA serviceWorker errors attributed to user code, not browser-extension', () => {
    const pwa = classifyRuntimeError({
      message:
        "SecurityError: Failed to read the 'serviceWorker' property from 'Navigator': Service worker is disabled because the context is sandboxed and lacks the 'allow-same-origin' flag.",
      filename: 'assets/pwa.js',
      lineno: 1,
      colno: 11,
      files,
      activePageId: html.id,
    });

    expect(pwa.category).toBe('sandbox-compatibility');
    expect(pwa.fileId).toBe(pwaJs.id);
    expect(pwa.line).toBe(1);
    expect(pwa.column).toBe(11);
  });

  it('attributes genuine project script errors to the exact matching file and never fabricates for unknown errors', () => {
    const proj = classifyRuntimeError({
      message: 'ReferenceError: foo is not defined',
      filename: 'assets/main.js',
      lineno: 4,
      colno: 2,
      files,
      activePageId: html.id,
    });
    expect(proj.category).toBe('project-runtime');
    expect(proj.fileId).toBe(mainJs.id);
    expect(proj.fatalToPreview).toBe(true);

    const unknown = classifyRuntimeError({
      message: 'Script error.',
      filename: '',
      lineno: 0,
      colno: 0,
      stack: '',
      files,
      activePageId: html.id,
    });
    expect(unknown.category).toBe('unknown');
    expect(unknown.fileId).toBeNull();
  });
});

describe('missing asset detection, spaces in filenames, and bridge validation', () => {
  it('collects missing HTML, srcset, xlink:href, and CSS asset references while handling spaces in paths', () => {
    const index = createProjectFile(
      'index.html',
      '<link rel="stylesheet" href="assets/style.css"><img src="assets/hero banner.png" srcset="assets/hero-2x.png 2x"><svg><use xlink:href="assets/icons.svg#arrow"></use></svg>',
    );
    const css = createProjectFile(
      'assets/style.css',
      '.bg { background-image: url("images/bg pattern.svg"); }',
    );
    const ws = repairWorkspace({
      files: { [index.id]: index, [css.id]: css },
      fileOrder: [index.id, css.id],
      activeFileId: index.id,
      entryFileId: index.id,
    });

    const refs = collectWorkspaceReferencedAssets(ws);
    expect([...refs].sort()).toEqual([
      'assets/hero banner.png',
      'assets/hero-2x.png',
      'assets/icons.svg',
      'assets/images/bg pattern.svg',
    ]);

    const composed = composePreviewDocument({
      workspace: ws,
      pageFile: index,
      assets: {
        a1: {
          id: 'a1',
          projectId: ws.id,
          name: 'bg pattern.svg',
          path: 'assets/images/bg pattern.svg',
          category: 'svg',
          mimeType: 'image/svg+xml',
          byteSize: 40,
          revision: 1,
          createdAt: 1,
          updatedAt: 1,
        },
      },
      instanceId: 'inst-space',
      revision: 1,
    });
    expect(composed.referencedAssets).toContain('assets/images/bg pattern.svg');
    expect(composed.html).toContain('__CC_ASSET__:assets/images/bg pattern.svg');

    expect(
      parseRuntimeMessage({
        __codeCompiler: 1,
        instanceId: 'inst-space',
        revision: 1,
        type: 'missing-resource',
        payload: { tag: 'img', path: 'assets/missing.png' },
      })?.type,
    ).toBe('missing-resource');
  });
});
