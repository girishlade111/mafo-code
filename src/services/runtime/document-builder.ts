import type { ProjectAssetMeta, ProjectFile, ProjectWorkspace, SourceFiles } from '@/types';
import { isScriptLanguage } from '@/types';
import { classifyReference, resolveProjectReference } from '@/services/project/project-paths';
import { transpileSource } from './transpiler';
import { isLegacyThreeFileWorkspace, LEGACY_FILE_IDS } from '@/services/project/virtual-filesystem';
import { createId } from '@/utils/id';
import { resolveCssStylesheet, rewriteCssUrls } from './css-resolver';
import {
  resolveEsModuleGraph,
  resolveInlineModuleDependencies,
  type ResolvedModuleUnit,
} from './js-resolver';
import { createRuntimeBridgeScript } from './runtime-bridge';

export interface PreviewDocumentOptions {
  instanceId: string;
  revision: number;
  restoreScroll?: { x: number; y: number };
}

export interface MissingResourceDiagnostic {
  referencingFile: string;
  missingPath: string;
  kind: 'css' | 'js' | 'asset';
}

export interface ComposedStylesheet {
  entryFileId: string;
  path: string;
  dependencyFileIds: string[];
  css: string;
  hasAssetTokens: boolean;
}

export interface ComposedPreviewDocument {
  html: string;
  pageId: string;
  pagePath: string;
  stylesheets: ComposedStylesheet[];
  scriptFileIds: string[];
  referencedAssets: string[];
  missingResources: MissingResourceDiagnostic[];
  warnings: string[];
}

const LOCAL_STYLE_BASENAMES = new Set(['style.css', 'styles.css', 'main.css']);
const LOCAL_SCRIPT_BASENAMES = new Set(['script.js', 'main.js', 'app.js']);

function isExternalReference(value: string): boolean {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value.trim());
}

function normalizeReference(value: string): string {
  const withoutQuery = value.trim().split(/[?#]/, 1)[0] ?? '';
  const withoutPrefix = withoutQuery.replace(/^\.?\//, '').replace(/^\/+/, '');
  return withoutPrefix.toLowerCase();
}

export function isLocalStylesheetReference(href: string): boolean {
  if (!href || isExternalReference(href)) return false;
  const normalized = normalizeReference(href);
  const base = normalized.split('/').pop() ?? '';
  return normalized === 'style.css' || LOCAL_STYLE_BASENAMES.has(base);
}

export function isLocalScriptReference(src: string): boolean {
  if (!src || isExternalReference(src)) return false;
  const normalized = normalizeReference(src);
  const base = normalized.split('/').pop() ?? '';
  return normalized === 'script.js' || LOCAL_SCRIPT_BASENAMES.has(base);
}

function escapeScriptText(source: string): string {
  return source.replace(/<\/script/gi, '<\\/script');
}

function escapeStyleText(source: string): string {
  return source.replace(/<\/style/gi, '<\\/style');
}

function serializeDoctype(doc: Document): string {
  const doctype = doc.doctype;
  if (!doctype) return '<!DOCTYPE html>';
  const publicId = doctype.publicId ? ` PUBLIC "${doctype.publicId}"` : '';
  const systemId = doctype.systemId ? ` "${doctype.systemId}"` : '';
  return `<!DOCTYPE ${doctype.name}${publicId}${systemId}>`;
}

function ensureHeadMetadata(doc: Document): void {
  const head = doc.head;
  if (!head) return;
  if (!head.querySelector('meta[charset]')) {
    const charset = doc.createElement('meta');
    charset.setAttribute('charset', 'utf-8');
    head.insertBefore(charset, head.firstChild);
  }
  if (!head.querySelector('meta[name="viewport"]')) {
    const viewport = doc.createElement('meta');
    viewport.setAttribute('name', 'viewport');
    viewport.setAttribute('content', 'width=device-width, initial-scale=1.0');
    head.insertBefore(viewport, head.firstChild);
  }
}

function splitFragment(reference: string): string {
  const idx = reference.indexOf('#');
  return idx >= 0 ? reference.slice(idx) : '';
}

function isJavaScriptMime(typeAttr: string | null): boolean {
  if (!typeAttr) return true;
  const lower = typeAttr.trim().toLowerCase();
  if (!lower || lower === 'module') return true;
  return (
    lower === 'text/javascript' ||
    lower === 'application/javascript' ||
    lower === 'application/ecmascript' ||
    lower === 'text/ecmascript'
  );
}

function parseMetaRefresh(content: string): { delayMs: number; href: string } | null {
  const match = /^\s*(\d+(?:\.\d+)?)\s*(?:;\s*url\s*=\s*(.+))?$/i.exec(content);
  if (!match) return null;
  const seconds = Number(match[1]);
  const rawUrl = (match[2] ?? '').trim().replace(/^['"]|['"]$/g, '');
  if (!rawUrl) return null;
  return {
    delayMs: Number.isFinite(seconds) ? Math.max(0, Math.round(seconds * 1000)) : 0,
    href: rawUrl,
  };
}

function rewriteElementAssetAttr(
  el: Element,
  attr: 'src' | 'poster' | 'href' | 'data',
  dataAttr: string,
  pagePath: string,
  assetPaths: ReadonlySet<string>,
  referencedAssets: Set<string>,
  missingResources: MissingResourceDiagnostic[],
): void {
  const raw = el.getAttribute(attr);
  if (!raw) return;
  const classified = classifyReference(raw, pagePath);
  if (
    classified.kind === 'empty' ||
    classified.kind === 'fragment' ||
    classified.kind === 'external' ||
    classified.kind === 'data' ||
    classified.kind === 'blob'
  ) {
    return;
  }

  if (classified.kind === 'unsafe' || classified.kind === 'escaping' || !classified.path) {
    el.removeAttribute(attr);
    missingResources.push({ referencingFile: pagePath, missingPath: raw, kind: 'asset' });
    return;
  }

  const fragment = splitFragment(raw);
  if (assetPaths.has(classified.path)) {
    referencedAssets.add(classified.path);
    el.removeAttribute(attr);
    el.setAttribute(dataAttr, `${classified.path}${fragment}`);
    return;
  }

  el.removeAttribute(attr);
  missingResources.push({
    referencingFile: pagePath,
    missingPath: classified.path,
    kind: 'asset',
  });
}

function rewriteSrcsetAttr(
  el: Element,
  pagePath: string,
  assetPaths: ReadonlySet<string>,
  referencedAssets: Set<string>,
  missingResources: MissingResourceDiagnostic[],
): void {
  const raw = el.getAttribute('srcset');
  if (!raw) return;

  const entries = raw.split(',');
  const mapped: string[] = [];
  let hasLocalAssets = false;

  for (const part of entries) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const spaceIdx = trimmed.search(/\s/);
    const urlPart = spaceIdx >= 0 ? trimmed.slice(0, spaceIdx) : trimmed;
    const descriptor = spaceIdx >= 0 ? trimmed.slice(spaceIdx) : '';
    const classified = classifyReference(urlPart, pagePath);
    if (
      classified.kind === 'external' ||
      classified.kind === 'data' ||
      classified.kind === 'blob'
    ) {
      mapped.push(trimmed);
      continue;
    }
    if (classified.kind === 'local' && classified.path && assetPaths.has(classified.path)) {
      hasLocalAssets = true;
      referencedAssets.add(classified.path);
      mapped.push(`${classified.path}${descriptor}`);
      continue;
    }
    missingResources.push({
      referencingFile: pagePath,
      missingPath: classified.kind === 'local' && classified.path ? classified.path : urlPart,
      kind: 'asset',
    });
  }

  if (hasLocalAssets) {
    el.removeAttribute('srcset');
    el.setAttribute('data-cc-srcset', mapped.join(', '));
  } else if (mapped.length === 0) {
    el.removeAttribute('srcset');
  }
}

export interface ComposePreviewInput {
  workspace: ProjectWorkspace;
  pageFile: ProjectFile;
  assets: Record<string, ProjectAssetMeta>;
  instanceId: string;
  revision: number;
  restoreScroll?: { x: number; y: number };
  restoreHash?: string;
}

/**
 * Project-aware preview document composer.
 * Resolves multiple local stylesheets, CSS @imports, CSS url(), multiple ordered/deferred/module
 * scripts, ES module dependency graphs, local images/SVG/fonts/audio/video assets, and installs
 * the virtual navigation & JSON fetch bridge before any user code runs.
 */
export function composePreviewDocument(input: ComposePreviewInput): ComposedPreviewDocument {
  if (typeof DOMParser === 'undefined') {
    throw new Error('DOMParser is not available in this environment.');
  }

  const { workspace, pageFile, assets, instanceId, revision } = input;
  const byPath = new Map<string, ProjectFile>();
  for (const file of Object.values(workspace.files)) {
    byPath.set(file.path, file);
  }
  const assetPaths = new Set<string>();
  for (const asset of Object.values(assets)) {
    assetPaths.add(asset.path);
  }

  const source = pageFile.content.trim()
    ? pageFile.content
    : '<!DOCTYPE html><html><head></head><body></body></html>';
  const doc = new DOMParser().parseFromString(source, 'text/html');
  if (!doc.head || !doc.body || !doc.documentElement) {
    throw new Error('The preview document could not be constructed.');
  }

  doc.querySelectorAll('[data-code-compiler]').forEach((node) => node.remove());
  ensureHeadMetadata(doc);

  const stylesheets: ComposedStylesheet[] = [];
  const scriptFileIds = new Set<string>();
  const referencedAssets = new Set<string>();
  const missingResources: MissingResourceDiagnostic[] = [];
  const warnings: string[] = [];
  const moduleUnitsMap = new Map<string, ResolvedModuleUnit>();
  const scriptMounts: Record<string, { path: string; type: string; defer: boolean; async: boolean }> = {};

  // 1. Handle <meta http-equiv="refresh"> safely without escaping the sandbox.
  let metaRefresh: { delayMs: number; href: string } | null = null;
  doc.querySelectorAll('meta[http-equiv]').forEach((meta) => {
    const eq = (meta.getAttribute('http-equiv') ?? '').trim().toLowerCase();
    if (eq !== 'refresh') return;
    const parsed = parseMetaRefresh(meta.getAttribute('content') ?? '');
    meta.remove();
    if (parsed && !isExternalReference(parsed.href)) {
      metaRefresh = parsed;
    } else if (parsed) {
      warnings.push(`Blocked external meta refresh to ${parsed.href}.`);
    }
  });

  // 2. Resolve <link> elements (stylesheets & icons).
  let hadLocalStylesheetTag = false;
  doc.querySelectorAll('link[href]').forEach((link) => {
    const rel = (link.getAttribute('rel') ?? '').toLowerCase();
    const href = link.getAttribute('href') ?? '';
    if (/\bstylesheet\b/.test(rel)) {
      if (!href || isExternalReference(href)) return;
      hadLocalStylesheetTag = true;
      const resolved = resolveProjectReference(href, pageFile.path);
      const cssFile = resolved ? byPath.get(resolved) : null;
      if (!cssFile || cssFile.language !== 'css') {
        missingResources.push({
          referencingFile: pageFile.path,
          missingPath: resolved ?? href,
          kind: 'css',
        });
        link.remove();
        return;
      }
      const resolvedCss = resolveCssStylesheet(cssFile, byPath, assetPaths);
      for (const a of resolvedCss.referencedAssets) referencedAssets.add(a);
      for (const m of resolvedCss.missingResources) {
        missingResources.push({ ...m, kind: 'asset' });
      }
      warnings.push(...resolvedCss.warnings);

      const style = doc.createElement('style');
      style.setAttribute('data-code-compiler', 'stylesheet');
      style.setAttribute('data-cc-stylesheet-path', cssFile.path);
      const media = link.getAttribute('media');
      if (media) style.setAttribute('media', media);

      const escaped = escapeStyleText(resolvedCss.css);
      if (resolvedCss.hasAssetTokens) {
        style.setAttribute('data-cc-css-template', escaped);
      } else {
        style.textContent = escaped;
      }
      stylesheets.push({
        entryFileId: cssFile.id,
        path: cssFile.path,
        dependencyFileIds: resolvedCss.dependencyFileIds,
        css: escaped,
        hasAssetTokens: resolvedCss.hasAssetTokens,
      });
      link.replaceWith(style);
      return;
    }

    if (/\bicon\b|\bshortcut\b|\bapple-touch-icon\b|\bmanifest\b/.test(rel)) {
      rewriteElementAssetAttr(
        link,
        'href',
        'data-cc-href',
        pageFile.path,
        assetPaths,
        referencedAssets,
        missingResources,
      );
    }
  });

  // 3. Rewrite inline <style> blocks for url(...) references.
  doc.querySelectorAll('style:not([data-code-compiler])').forEach((styleNode) => {
    const rawCss = styleNode.textContent ?? '';
    const rewritten = rewriteCssUrls(rawCss, pageFile.path, assetPaths);
    for (const a of rewritten.referencedAssets) referencedAssets.add(a);
    for (const m of rewritten.missingResources) {
      missingResources.push({ ...m, kind: 'asset' });
    }
    const escaped = escapeStyleText(rewritten.css);
    if (rewritten.hasAssetTokens) {
      styleNode.setAttribute('data-cc-css-template', escaped);
      styleNode.textContent = '';
    } else {
      styleNode.textContent = escaped;
    }
  });

  // 4. Rewrite inline style="..." attributes containing url(...).
  doc.querySelectorAll('[style]').forEach((el) => {
    const rawStyle = el.getAttribute('style');
    if (!rawStyle || !/url\s*\(/i.test(rawStyle)) return;
    const rewritten = rewriteCssUrls(rawStyle, pageFile.path, assetPaths);
    for (const a of rewritten.referencedAssets) referencedAssets.add(a);
    for (const m of rewritten.missingResources) {
      missingResources.push({ ...m, kind: 'asset' });
    }
    if (rewritten.hasAssetTokens) {
      el.setAttribute('data-cc-inline-style', rewritten.css);
      el.removeAttribute('style');
    } else {
      el.setAttribute('style', rewritten.css);
    }
  });

  // 5. Rewrite local media & image elements.
  doc.querySelectorAll('img').forEach((img) => {
    rewriteElementAssetAttr(img, 'src', 'data-cc-src', pageFile.path, assetPaths, referencedAssets, missingResources);
    rewriteSrcsetAttr(img, pageFile.path, assetPaths, referencedAssets, missingResources);
  });
  doc.querySelectorAll('picture source, video source, audio source').forEach((sourceEl) => {
    rewriteElementAssetAttr(sourceEl, 'src', 'data-cc-src', pageFile.path, assetPaths, referencedAssets, missingResources);
    rewriteSrcsetAttr(sourceEl, pageFile.path, assetPaths, referencedAssets, missingResources);
  });
  doc.querySelectorAll('video').forEach((video) => {
    rewriteElementAssetAttr(video, 'src', 'data-cc-src', pageFile.path, assetPaths, referencedAssets, missingResources);
    rewriteElementAssetAttr(video, 'poster', 'data-cc-poster', pageFile.path, assetPaths, referencedAssets, missingResources);
  });
  doc.querySelectorAll('audio, track').forEach((media) => {
    rewriteElementAssetAttr(media, 'src', 'data-cc-src', pageFile.path, assetPaths, referencedAssets, missingResources);
  });
  doc.querySelectorAll('object[data]').forEach((obj) => {
    rewriteElementAssetAttr(obj, 'data', 'data-cc-src', pageFile.path, assetPaths, referencedAssets, missingResources);
  });
  doc.querySelectorAll('use, image').forEach((svgEl) => {
    if (svgEl.hasAttribute('href')) {
      rewriteElementAssetAttr(svgEl, 'href', 'data-cc-href', pageFile.path, assetPaths, referencedAssets, missingResources);
    } else if (svgEl.hasAttribute('xlink:href')) {
      const raw = svgEl.getAttribute('xlink:href');
      if (raw) {
        svgEl.removeAttribute('xlink:href');
        svgEl.setAttribute('href', raw);
        rewriteElementAssetAttr(svgEl, 'href', 'data-cc-href', pageFile.path, assetPaths, referencedAssets, missingResources);
      }
    }
  });

  // 6. Resolve <script> tags in document order (local classic, defer, async, module, inline).
  let hadLocalScriptTag = false;
  doc.querySelectorAll('script').forEach((node) => {
    const typeAttr = node.getAttribute('type');
    if (!isJavaScriptMime(typeAttr)) return;
    const src = node.getAttribute('src');
    const isModule = (typeAttr ?? '').trim().toLowerCase() === 'module';

    if (!src) {
      if (isModule && node.textContent) {
        const inlineDeps = resolveInlineModuleDependencies(node.textContent, pageFile.path, byPath);
        for (const unit of inlineDeps.modules) {
          if (!moduleUnitsMap.has(unit.path)) moduleUnitsMap.set(unit.path, unit);
        }
        for (const id of inlineDeps.dependencyFileIds) scriptFileIds.add(id);
        for (const m of inlineDeps.missingModules) {
          missingResources.push({ ...m, kind: 'js' });
        }
        warnings.push(...inlineDeps.warnings);
        if (inlineDeps.rewrites.length > 0) {
          const originalCode = node.textContent;
          const inlineId = createId('mod');
          moduleUnitsMap.set(`__inline__/${inlineId}.mjs`, {
            fileId: pageFile.id,
            path: `__inline__/${inlineId}.mjs`,
            code: `${originalCode}\n//# sourceURL=${pageFile.path}`,
            rewrites: inlineDeps.rewrites,
          });
          scriptMounts[inlineId] = {
            path: `__inline__/${inlineId}.mjs`,
            type: 'module',
            defer: false,
            async: false,
          };
          const stub = doc.createElement('script');
          stub.setAttribute('data-code-compiler', 'user-script-stub');
          stub.textContent = `window.__ccMountScript(${JSON.stringify(inlineId)});`;
          node.replaceWith(stub);
        }
      }
      return;
    }

    if (isExternalReference(src)) return;
    hadLocalScriptTag = true;

    const resolved = resolveProjectReference(src, pageFile.path);
    const jsFile = resolved ? byPath.get(resolved) : null;
    if (!jsFile || !isScriptLanguage(jsFile.language)) {
      missingResources.push({
        referencingFile: pageFile.path,
        missingPath: resolved ?? src,
        kind: 'js',
      });
      node.remove();
      return;
    }

    const hasDefer = node.hasAttribute('defer');
    const hasAsync = node.hasAttribute('async');

    if (isModule) {
      const graph = resolveEsModuleGraph(jsFile, byPath);
      for (const unit of graph.modules) {
        if (!moduleUnitsMap.has(unit.path)) moduleUnitsMap.set(unit.path, unit);
      }
      for (const id of graph.dependencyFileIds) scriptFileIds.add(id);
      for (const m of graph.missingModules) {
        missingResources.push({ ...m, kind: 'js' });
      }
      warnings.push(...graph.warnings);

      const mountId = createId('mod');
      scriptMounts[mountId] = {
        path: jsFile.path,
        type: 'module',
        defer: hasDefer,
        async: hasAsync,
      };
      const stub = doc.createElement('script');
      stub.setAttribute('data-code-compiler', 'user-script-stub');
      stub.textContent = `window.__ccMountScript(${JSON.stringify(mountId)});`;
      node.replaceWith(stub);
      return;
    }

    scriptFileIds.add(jsFile.id);
    if (hasDefer || hasAsync) {
      if (!moduleUnitsMap.has(jsFile.path)) {
        const transpiled = transpileSource(jsFile.content, jsFile.language, jsFile.path);
        moduleUnitsMap.set(jsFile.path, {
          fileId: jsFile.id,
          path: jsFile.path,
          code: `${transpiled.code}\n//# sourceURL=${jsFile.path}`,
          rewrites: [],
        });
      }
      const mountId = createId('scr');
      scriptMounts[mountId] = {
        path: jsFile.path,
        type: '',
        defer: hasDefer,
        async: hasAsync,
      };
      const stub = doc.createElement('script');
      stub.setAttribute('data-code-compiler', 'user-script-stub');
      stub.textContent = `window.__ccMountScript(${JSON.stringify(mountId)});`;
      node.replaceWith(stub);
      return;
    }

    const inlineScript = doc.createElement('script');
    inlineScript.setAttribute('data-code-compiler', 'user-script');
    inlineScript.setAttribute('data-cc-script-path', jsFile.path);
    const transpiled = transpileSource(jsFile.content, jsFile.language, jsFile.path);
    inlineScript.textContent = transpiled.code.trim()
      ? `${escapeScriptText(transpiled.code)}\n//# sourceURL=${jsFile.path}`
      : '';
    node.replaceWith(inlineScript);
  });

  // 7. Narrow legacy compatibility fallback ONLY for 3-file starter workspaces omitting link/script tags.
  if (isLegacyThreeFileWorkspace(workspace)) {
    const cssFile = workspace.files[LEGACY_FILE_IDS.css];
    const jsFile = workspace.files[LEGACY_FILE_IDS.js];
    if (!hadLocalStylesheetTag && cssFile && cssFile.content.trim()) {
      const resolvedCss = resolveCssStylesheet(cssFile, byPath, assetPaths);
      const style = doc.createElement('style');
      style.id = 'cc-injected-style';
      style.setAttribute('data-code-compiler', 'stylesheet');
      style.setAttribute('data-cc-stylesheet-path', cssFile.path);
      style.textContent = escapeStyleText(resolvedCss.css);
      doc.head.appendChild(style);
      stylesheets.push({
        entryFileId: cssFile.id,
        path: cssFile.path,
        dependencyFileIds: resolvedCss.dependencyFileIds,
        css: escapeStyleText(resolvedCss.css),
        hasAssetTokens: resolvedCss.hasAssetTokens,
      });
    }
    if (!hadLocalScriptTag && jsFile && jsFile.content.trim()) {
      scriptFileIds.add(jsFile.id);
      const script = doc.createElement('script');
      script.setAttribute('data-code-compiler', 'user-script');
      script.setAttribute('data-cc-script-path', jsFile.path);
      const transpiled = transpileSource(jsFile.content, jsFile.language, jsFile.path);
      script.textContent = `${escapeScriptText(transpiled.code)}\n//# sourceURL=${jsFile.path}`;
      doc.body.appendChild(script);
    }
  }

  // 8. Inject the runtime bridge at the very beginning of <head>.
  const bridge = doc.createElement('script');
  bridge.setAttribute('data-code-compiler', 'runtime-bridge');
  bridge.textContent = createRuntimeBridgeScript({
    instanceId,
    revision,
    restoreScroll: input.restoreScroll ?? { x: 0, y: 0 },
    currentPagePath: pageFile.path,
    knownAssetPaths: [...assetPaths],
    referencedAssets: [...referencedAssets],
    moduleUnits: [...moduleUnitsMap.values()],
    scriptMounts,
    restoreHash: input.restoreHash ?? '',
    metaRefresh,
  });
  doc.head.insertBefore(bridge, doc.head.firstChild);

  return {
    html: `${serializeDoctype(doc)}${doc.documentElement.outerHTML}`,
    pageId: pageFile.id,
    pagePath: pageFile.path,
    stylesheets,
    scriptFileIds: [...scriptFileIds],
    referencedAssets: [...referencedAssets],
    missingResources,
    warnings,
  };
}

/**
 * Build a compact, sandboxed missing-page diagnostic document when a project
 * links to a nonexistent HTML page and has no custom 404.html.
 */
export function buildMissingPageDocument(input: {
  requestedPath: string;
  fromPath: string;
  instanceId: string;
  revision: number;
}): string {
  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const bridge = createRuntimeBridgeScript({
    instanceId: input.instanceId,
    revision: input.revision,
    restoreScroll: { x: 0, y: 0 },
    currentPagePath: input.requestedPath,
    knownAssetPaths: [],
    referencedAssets: [],
    moduleUnits: [],
    scriptMounts: {},
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Page not found</title>
<script data-code-compiler="runtime-bridge">${escapeScriptText(bridge)}</script>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; background: #18191a; color: #d5d5d5; font-family: Inter, "Segoe UI", system-ui, sans-serif; }
  main { width: min(460px, 100%); padding: 20px; border: 1px solid #38393a; border-radius: 5px; background: #202122; }
  .eyebrow { margin: 0 0 6px; font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: #d9c473; }
  h1 { margin: 0 0 8px; font-size: 16px; font-weight: 600; }
  p { margin: 0 0 12px; font-size: 13px; line-height: 1.55; color: #a5a5a5; }
  code { font-family: "JetBrains Mono", Consolas, monospace; font-size: 12px; color: #d5d5d5; background: #18191a; padding: 1px 5px; border: 1px solid #38393a; border-radius: 3px; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
  button { height: 28px; padding: 0 12px; border: 1px solid #38393a; border-radius: 4px; background: #292a2b; color: #d5d5d5; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover { background: #2f3031; }
  button.primary { background: #d5d5d5; color: #18191a; border-color: #d5d5d5; }
</style>
</head>
<body>
  <main role="alert">
    <p class="eyebrow">Virtual page not found</p>
    <h1>${escapeHtml(input.requestedPath)}</h1>
    <p>This local page does not exist in the active project (linked from <code>${escapeHtml(input.fromPath)}</code>).</p>
    <div class="actions">
      <button type="button" data-cc-nav="back">Back to previous page</button>
      <button type="button" class="primary" data-cc-nav="home">Go to entry page</button>
    </div>
  </main>
</body>
</html>`;
}

/**
 * Legacy single-page document builder retained for existing unit test compatibility.
 */
export function buildPreviewDocument(sources: SourceFiles, options: PreviewDocumentOptions): string {
  if (typeof DOMParser === 'undefined') {
    throw new Error('DOMParser is not available in this environment.');
  }

  const { html, css, js } = sources;
  const parser = new DOMParser();
  const source = html.trim() ? html : '<!DOCTYPE html><html><head></head><body></body></html>';
  const doc = parser.parseFromString(source, 'text/html');

  if (!doc.head || !doc.body || !doc.documentElement) {
    throw new Error('The preview document could not be constructed.');
  }

  doc.querySelectorAll('[data-code-compiler]').forEach((node) => node.remove());
  ensureHeadMetadata(doc);

  const bridge = doc.createElement('script');
  bridge.setAttribute('data-code-compiler', 'runtime-bridge');
  bridge.textContent = createRuntimeBridgeScript(
    options.instanceId,
    options.revision,
    options.restoreScroll ?? { x: 0, y: 0 },
  );
  doc.head.insertBefore(bridge, doc.head.firstChild);

  const style = doc.createElement('style');
  style.id = 'cc-injected-style';
  style.setAttribute('data-code-compiler', 'stylesheet');
  style.textContent = escapeStyleText(css);

  let stylePlaced = false;
  doc.querySelectorAll('link[href]').forEach((link) => {
    const href = link.getAttribute('href') ?? '';
    if (!isLocalStylesheetReference(href)) return;
    if (!stylePlaced) {
      link.replaceWith(style);
      stylePlaced = true;
    } else {
      link.remove();
    }
  });
  if (!stylePlaced) {
    doc.head.appendChild(style);
  }

  const script = doc.createElement('script');
  script.setAttribute('data-code-compiler', 'user-script');
  script.textContent = js.trim()
    ? `${escapeScriptText(js)}\n//# sourceURL=script.js`
    : '';

  let scriptPlaced = false;
  doc.querySelectorAll('script[src]').forEach((node) => {
    const src = node.getAttribute('src') ?? '';
    if (!isLocalScriptReference(src)) return;
    if (!scriptPlaced && js.trim()) {
      const type = node.getAttribute('type');
      if (type === 'module') script.setAttribute('type', 'module');
      node.replaceWith(script);
      scriptPlaced = true;
    } else {
      node.remove();
    }
  });
  if (!scriptPlaced && js.trim()) {
    doc.body.appendChild(script);
  }

  return `${serializeDoctype(doc)}${doc.documentElement.outerHTML}`;
}

/**
 * Prepare HTML for ZIP export without mutating the editor content.
 * Local stylesheet and script references are added only when missing.
 */
export function buildExportHtml(html: string): string {
  if (typeof DOMParser === 'undefined') throw new Error('DOMParser is not available.');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('[data-code-compiler]').forEach((node) => node.remove());
  ensureHeadMetadata(doc);
  const canonical = (value: string | null, name: string) => {
    const path = value?.trim().split(/[?#]/, 1)[0] ?? '';
    return path === name || path === './' + name || path === '/' + name;
  };
  if (!Array.from(doc.querySelectorAll('link[rel~="stylesheet"][href]')).some((link) => canonical(link.getAttribute('href'), 'style.css'))) {
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'style.css';
    doc.head.appendChild(link);
  }
  if (!Array.from(doc.querySelectorAll('script[src]')).some((script) => canonical(script.getAttribute('src'), 'script.js'))) {
    const script = doc.createElement('script');
    script.src = 'script.js';
    doc.body.appendChild(script);
  }
  return `${serializeDoctype(doc)}\n${doc.documentElement.outerHTML}`;
}

/**
 * Scan all HTML and CSS files in a workspace to identify every local asset path
 * referenced by the project (used for missing-asset detection and recovery imports).
 */
export function collectWorkspaceReferencedAssets(workspace: ProjectWorkspace): Set<string> {
  const referenced = new Set<string>();
  if (typeof DOMParser === 'undefined') return referenced;

  const byPath = new Map<string, ProjectFile>();
  for (const file of Object.values(workspace.files)) {
    byPath.set(file.path, file);
  }
  const emptyAssets = new Set<string>();

  const recordRef = (raw: string | null, fromPath: string) => {
    if (!raw) return;
    const resolved = resolveProjectReference(raw, fromPath);
    if (!resolved) return;
    if (!byPath.has(resolved)) {
      referenced.add(resolved);
    }
  };

  for (const file of Object.values(workspace.files)) {
    if (file.language === 'css') {
      const res = rewriteCssUrls(file.content, file.path, emptyAssets);
      for (const m of res.missingResources) {
        if (!byPath.has(m.missingPath)) referenced.add(m.missingPath);
      }
      continue;
    }
    if (file.language !== 'html') continue;

    const doc = new DOMParser().parseFromString(file.content, 'text/html');
    doc.querySelectorAll('img[src], video[src], audio[src], source[src], track[src]').forEach((el) => {
      recordRef(el.getAttribute('src'), file.path);
    });
    doc.querySelectorAll('video[poster]').forEach((el) => {
      recordRef(el.getAttribute('poster'), file.path);
    });
    doc.querySelectorAll('img[srcset], source[srcset]').forEach((el) => {
      const srcset = el.getAttribute('srcset') ?? '';
      for (const part of srcset.split(',')) {
        const url = part.trim().split(/\s+/)[0];
        if (url) recordRef(url, file.path);
      }
    });
    doc.querySelectorAll('link[href]').forEach((el) => {
      const rel = (el.getAttribute('rel') ?? '').toLowerCase();
      if (/\bicon\b|\bshortcut\b|\bapple-touch-icon\b/.test(rel)) {
        recordRef(el.getAttribute('href'), file.path);
      }
    });
    doc.querySelectorAll('use, image').forEach((el) => {
      recordRef(el.getAttribute('href') ?? el.getAttribute('xlink:href'), file.path);
    });
    doc.querySelectorAll('style').forEach((styleNode) => {
      const res = rewriteCssUrls(styleNode.textContent ?? '', file.path, emptyAssets);
      for (const m of res.missingResources) {
        if (!byPath.has(m.missingPath)) referenced.add(m.missingPath);
      }
    });
    doc.querySelectorAll('[style]').forEach((el) => {
      const inline = el.getAttribute('style') ?? '';
      if (!/url\s*\(/i.test(inline)) return;
      const res = rewriteCssUrls(inline, file.path, emptyAssets);
      for (const m of res.missingResources) {
        if (!byPath.has(m.missingPath)) referenced.add(m.missingPath);
      }
    });
  }

  return referenced;
}
