// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  classifyReference,
  resolveLocalReferenceParts,
  resolveProjectReference,
} from '@/services/project/project-paths';
import {
  createProjectFile,
  findCustom404Page,
  repairWorkspace,
  resolveVirtualHtmlPage,
} from '@/services/project/virtual-filesystem';
import { derivePreviewBundle } from '@/services/project/preview-adapter';
import { resolveCssStylesheet } from '@/services/runtime/css-resolver';
import { resolveEsModuleGraph } from '@/services/runtime/js-resolver';
import { composePreviewDocument, buildMissingPageDocument } from '@/services/runtime/document-builder';
import { parseRuntimeMessage } from '@/services/runtime/bridge-validation';
import type { ProjectAssetMeta } from '@/types';

function makeWorkspace(entries: Array<[string, string]>, assets: string[] = []) {
  const files = entries.map(([path, content]) => createProjectFile(path, content));
  const fileMap = Object.fromEntries(files.map((f) => [f.id, f]));
  const ws = repairWorkspace({
    files: fileMap,
    fileOrder: files.map((f) => f.id),
    activeFileId: files[0]?.id ?? null,
    entryFileId: files.find((f) => f.path === 'index.html')?.id ?? files[0]?.id ?? null,
  });
  const assetMap: Record<string, ProjectAssetMeta> = {};
  for (let i = 0; i < assets.length; i += 1) {
    const path = assets[i];
    assetMap[`asset-${i}`] = {
      id: `asset-${i}`,
      projectId: ws.id,
      name: path.split('/').pop() ?? path,
      path,
      category: path.endsWith('.svg') ? 'svg' : path.endsWith('.woff2') ? 'font' : 'image',
      mimeType: path.endsWith('.svg') ? 'image/svg+xml' : path.endsWith('.woff2') ? 'font/woff2' : 'image/png',
      byteSize: 128,
      revision: 1,
      createdAt: 1,
      updatedAt: 1,
    };
  }
  return { ws, assetMap, files };
}

describe('virtual path & page resolution', () => {
  it('resolves relative, root-relative, encoded, query, and directory index targets without escaping root', () => {
    expect(resolveProjectReference('../assets/style.css?v=2#top', 'pages/about.html')).toBe('assets/style.css');
    expect(resolveProjectReference('/assets/main.js', 'pages/deep/sub.html')).toBe('assets/main.js');
    expect(resolveProjectReference('assets/my%20image.png', 'index.html')).toBe('assets/my image.png');
    expect(resolveProjectReference('../../etc/passwd', 'pages/about.html')).toBeNull();
    expect(classifyReference('#contact', 'index.html')).toEqual({ kind: 'fragment', hash: '#contact' });
    expect(classifyReference('https://example.com/work.html', 'index.html').kind).toBe('external');
    expect(resolveLocalReferenceParts('work.html?tab=web#hero', 'index.html')).toEqual({
      path: 'work.html',
      query: '?tab=web',
      hash: '#hero',
      isDirectory: false,
    });
  });

  it('resolves multi-page HTML navigation and detects missing pages or custom 404.html', () => {
    const { ws } = makeWorkspace([
      ['index.html', '<a href="pages/services.html">Services</a>'],
      ['work.html', '<h1>Work</h1>'],
      ['pages/services.html', '<a href="../index.html">Home</a>'],
      ['blog/index.html', '<h1>Blog</h1>'],
      ['404.html', '<h1>Custom 404</h1>'],
    ]);

    const fromServices = resolveVirtualHtmlPage(ws, '../index.html', 'pages/services.html');
    expect(fromServices?.file?.path).toBe('index.html');

    const rootRel = resolveVirtualHtmlPage(ws, '/work.html?filter=ui#top', 'pages/services.html');
    expect(rootRel?.file?.path).toBe('work.html');
    expect(rootRel?.query).toBe('?filter=ui');
    expect(rootRel?.hash).toBe('#top');

    const dirIndex = resolveVirtualHtmlPage(ws, 'blog/', 'index.html');
    expect(dirIndex?.file?.path).toBe('blog/index.html');

    const missing = resolveVirtualHtmlPage(ws, 'missing-page.html', 'index.html');
    expect(missing?.file).toBeNull();
    expect(missing?.requestedPath).toBe('missing-page.html');
    expect(findCustom404Page(ws)?.path).toBe('404.html');
  });
});

describe('multi-CSS, @import, ES module, and asset document composition', () => {
  it('resolves CSS @import chains, detects cycles, and rewrites url() relative to each stylesheet', () => {
    const { ws, assetMap } = makeWorkspace(
      [
        ['index.html', '<link rel="stylesheet" href="assets/css/style.css">'],
        [
          'assets/css/style.css',
          '@import "./reset.css";\n@import "./loop.css";\n.hero { background: url("../images/hero.svg#bg"); }',
        ],
        ['assets/css/reset.css', '@font-face { font-family: "Test"; src: url("../fonts/test.woff2") format("woff2"); }'],
        ['assets/css/loop.css', '@import "./style.css";\nbody { color: #222; }'],
      ],
      ['assets/images/hero.svg', 'assets/fonts/test.woff2'],
    );
    const byPath = new Map(Object.values(ws.files).map((f) => [f.path, f]));
    const styleFile = byPath.get('assets/css/style.css')!;
    const resolved = resolveCssStylesheet(
      styleFile,
      byPath,
      new Set(Object.values(assetMap).map((a) => a.path)),
    );

    expect(resolved.referencedAssets).toContain('assets/images/hero.svg');
    expect(resolved.referencedAssets).toContain('assets/fonts/test.woff2');
    expect(resolved.css).toContain('__CC_ASSET__:assets/images/hero.svg#bg');
    expect(resolved.css).toContain('__CC_ASSET__:assets/fonts/test.woff2');
    expect(resolved.warnings.some((w) => /circular/i.test(w))).toBe(true);
  });

  it('resolves ES module graphs in topological order and avoids duplicate execution', () => {
    const { ws } = makeWorkspace([
      ['index.html', '<script type="module" src="assets/js/main.js"></script>'],
      ['assets/js/main.js', 'import { a } from "./a.js";\nimport { b } from "./b.js";\nconsole.log(a, b);'],
      ['assets/js/a.js', 'import { shared } from "./shared.js";\nexport const a = shared + 1;'],
      ['assets/js/b.js', 'import { shared } from "./shared.js";\nexport const b = shared + 2;'],
      ['assets/js/shared.js', 'export const shared = 10;'],
    ]);
    const byPath = new Map(Object.values(ws.files).map((f) => [f.path, f]));
    const graph = resolveEsModuleGraph(byPath.get('assets/js/main.js')!, byPath);
    const order = graph.modules.map((m) => m.path);
    expect(order.indexOf('assets/js/shared.js')).toBeLessThan(order.indexOf('assets/js/a.js'));
    expect(order.indexOf('assets/js/shared.js')).toBeLessThan(order.indexOf('assets/js/b.js'));
    expect(order.indexOf('assets/js/main.js')).toBe(order.length - 1);
    expect(new Set(order).size).toBe(4);
  });

  it('composes multi-page preview documents without leaving un-rewritten local asset URLs or obsolete notices', () => {
    const { ws, assetMap } = makeWorkspace(
      [
        [
          'index.html',
          '<!DOCTYPE html><html><head><link rel="stylesheet" href="assets/css/style.css"></head><body><img src="assets/images/photo.png"><video poster="assets/images/poster.png" src="assets/video/clip.mp4"></video><script defer src="assets/js/main.js"></script></body></html>',
        ],
        ['work.html', '<h1>Work</h1>'],
        ['assets/css/style.css', 'body { background: url("../images/photo.png"); }'],
        ['assets/js/main.js', 'console.log("ok");'],
      ],
      ['assets/images/photo.png', 'assets/images/poster.png', 'assets/video/clip.mp4'],
    );

    const bundle = derivePreviewBundle(ws, assetMap);
    expect(bundle.unsupportedNotices.join(' ')).not.toContain('later phase');

    const composed = composePreviewDocument({
      workspace: ws,
      pageFile: ws.files[bundle.activeWebsitePageId!]!,
      assets: assetMap,
      instanceId: 'inst-1',
      revision: 1,
    });
    expect(composed.referencedAssets).toEqual(
      expect.arrayContaining(['assets/images/photo.png', 'assets/images/poster.png', 'assets/video/clip.mp4']),
    );
    expect(composed.html).toContain('data-cc-src="assets/images/photo.png"');
    expect(composed.html).toContain('data-cc-poster="assets/images/poster.png"');
    expect(composed.html).not.toContain('<img src="assets/images/photo.png"');
    expect(composed.html).toContain('window.__ccMountScript');
  });

  it('builds isolated missing-page diagnostic documents and validates new bridge messages', () => {
    const doc = buildMissingPageDocument({
      requestedPath: 'missing.html',
      fromPath: 'index.html',
      instanceId: 'inst-2',
      revision: 1,
    });
    expect(doc).toContain('missing.html');
    expect(doc).toContain('index.html');
    expect(doc).toContain('data-cc-nav="back"');

    expect(
      parseRuntimeMessage({
        __codeCompiler: 1,
        instanceId: 'inst-2',
        revision: 1,
        type: 'navigate',
        payload: { href: 'work.html', replace: false },
      })?.type,
    ).toBe('navigate');
    expect(
      parseRuntimeMessage({
        __codeCompiler: 1,
        instanceId: 'inst-2',
        revision: 1,
        type: 'fetch-resource',
        payload: { requestId: 'r1', url: 'data/products.json', method: 'GET' },
      })?.type,
    ).toBe('fetch-resource');
  });
});
