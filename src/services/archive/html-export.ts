import type { ProjectAssetMeta, ProjectFile, ProjectWorkspace } from '@/types';
import { isScriptLanguage } from '@/types';
import { classifyReference } from '@/services/project/project-paths';
import { orderedProjectFiles } from '@/services/project/virtual-filesystem';
import { resolveCssStylesheet } from '@/services/runtime/css-resolver';
import {
  resolveEsModuleGraph,
  resolveInlineModuleDependencies,
  type ResolvedModuleUnit,
} from '@/services/runtime/js-resolver';
import { transpileSource } from '@/services/runtime/transpiler';
import { getAssetBlob } from '@/services/storage/asset-repository';
import { downloadBlob } from './zip-export';

const ASSET_TOKEN = /__CC_ASSET__:([^"')]+)/g;

export interface StandaloneExportResult {
  html: string;
  missing: string[];
}

function escapeStyleText(source: string): string {
  return source.replace(/<\/style/gi, '<\\/style');
}

function escapeScriptText(source: string): string {
  return source.replace(/<\/script/gi, '<\\/script');
}

function serializeDoctype(doc: Document): string {
  const doctype = doc.doctype;
  return doctype ? `<!DOCTYPE ${doctype.name}>` : '<!DOCTYPE html>';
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

async function blobToDataUrl(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:${blob.type || 'application/octet-stream'};base64,${btoa(binary)}`;
}

interface ExportContext {
  byPath: Map<string, ProjectFile>;
  assetByPath: Map<string, ProjectAssetMeta>;
  resolveBlob: (assetId: string) => Promise<Blob | null>;
  cache: Map<string, string | null>;
  missing: Set<string>;
}

async function assetDataUrl(context: ExportContext, path: string): Promise<string | null> {
  if (context.cache.has(path)) return context.cache.get(path) ?? null;
  const meta = context.assetByPath.get(path);
  if (!meta) {
    context.cache.set(path, null);
    context.missing.add(path);
    return null;
  }
  const blob = await context.resolveBlob(meta.id);
  if (!blob) {
    context.cache.set(path, null);
    context.missing.add(path);
    return null;
  }
  const url = await blobToDataUrl(blob);
  context.cache.set(path, url);
  return url;
}

function localPath(reference: string, fromPath: string): string | null {
  const classified = classifyReference(reference, fromPath);
  if (classified.kind !== 'local' || !classified.path) return null;
  return classified.path;
}

function pickEntryPage(workspace: ProjectWorkspace): ProjectFile | null {
  const entry = workspace.entryFileId ? workspace.files[workspace.entryFileId] : null;
  if (entry && entry.language === 'html') return entry;
  return orderedProjectFiles(workspace).find((file) => file.language === 'html') ?? null;
}

/** Replace __CC_ASSET__: tokens in CSS text with inline data URLs. */
async function inlineCssAssets(css: string, context: ExportContext): Promise<string> {
  const matches = [...css.matchAll(ASSET_TOKEN)];
  if (matches.length === 0) return css;

  let output = '';
  let cursor = 0;
  for (const match of matches) {
    const raw = match[1] ?? '';
    const hashIndex = raw.indexOf('#');
    const path = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
    const fragment = hashIndex >= 0 ? raw.slice(hashIndex) : '';
    const url = await assetDataUrl(context, path);
    output += css.slice(cursor, match.index ?? 0) + (url ? `${url}${fragment}` : 'data:,');
    cursor = (match.index ?? 0) + match[0].length;
  }
  output += css.slice(cursor);
  return output;
}

/** Rewrite local url(...) references in CSS text to data URLs. */
async function inlineCssUrls(
  css: string,
  fromPath: string,
  context: ExportContext,
): Promise<string> {
  const matches = [...css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi)];
  if (matches.length === 0) return css;

  let output = '';
  let cursor = 0;
  for (const match of matches) {
    const raw = match[2] ?? '';
    const path = localPath(raw, fromPath);
    const url = path && context.assetByPath.has(path) ? await assetDataUrl(context, path) : null;
    if (url) {
      const hashIndex = raw.indexOf('#');
      const fragment = hashIndex >= 0 ? raw.slice(hashIndex) : '';
      output += css.slice(cursor, match.index ?? 0) + `url("${url}${fragment}")`;
      cursor = (match.index ?? 0) + match[0].length;
    }
  }
  output += css.slice(cursor);
  return output;
}

async function inlineSrcset(
  raw: string,
  fromPath: string,
  context: ExportContext,
): Promise<string> {
  const parts = raw.split(',');
  const out: string[] = [];
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const spaceIdx = trimmed.search(/\s/);
    const urlPart = spaceIdx >= 0 ? trimmed.slice(0, spaceIdx) : trimmed;
    const descriptor = spaceIdx >= 0 ? trimmed.slice(spaceIdx) : '';
    const path = localPath(urlPart, fromPath);
    const url = path && context.assetByPath.has(path) ? await assetDataUrl(context, path) : null;
    out.push(url ? `${url}${descriptor}` : trimmed);
  }
  return out.join(', ');
}

async function inlineElementAttr(
  el: Element,
  attr: string,
  fromPath: string,
  context: ExportContext,
): Promise<void> {
  const raw = el.getAttribute(attr);
  if (!raw) return;
  const path = localPath(raw, fromPath);
  if (!path || !context.assetByPath.has(path)) return;
  const url = await assetDataUrl(context, path);
  if (!url) return;
  const hashIndex = raw.indexOf('#');
  const fragment = hashIndex >= 0 ? raw.slice(hashIndex) : '';
  el.setAttribute(attr, `${url}${fragment}`);
}

/** Build a data URL for a module unit, with local imports pointing at dependency data URLs. */
function moduleDataUrl(unit: ResolvedModuleUnit, resolved: Map<string, string>): string {
  let code = unit.code;
  const rewrites = [...unit.rewrites].sort((a, b) => b.start - a.start);
  for (const rw of rewrites) {
    const target = resolved.get(rw.resolvedPath);
    if (!target) continue;
    code = `${code.slice(0, rw.start)}${target}${code.slice(rw.end)}`;
  }
  return `data:text/javascript;charset=utf-8,${encodeURIComponent(code)}`;
}

function buildModuleGraphUrl(
  modules: ResolvedModuleUnit[],
  entryPath: string,
): string | null {
  const resolved = new Map<string, string>();
  for (const unit of modules) {
    resolved.set(unit.path, moduleDataUrl(unit, resolved));
  }
  return resolved.get(entryPath) ?? null;
}

async function processStylesheets(doc: Document, pagePath: string, context: ExportContext): Promise<void> {
  const assetPaths = new Set(context.assetByPath.keys());

  for (const link of Array.from(doc.querySelectorAll('link[href]'))) {
    const rel = (link.getAttribute('rel') ?? '').toLowerCase();
    const href = link.getAttribute('href') ?? '';
    if (!/\bstylesheet\b/.test(rel)) continue;
    const path = localPath(href, pagePath);
    const cssFile = path ? context.byPath.get(path) : null;
    if (!cssFile || cssFile.language !== 'css') continue;

    const resolved = resolveCssStylesheet(cssFile, context.byPath, assetPaths);
    const css = await inlineCssAssets(resolved.css, context);
    const style = doc.createElement('style');
    const media = link.getAttribute('media');
    if (media) style.setAttribute('media', media);
    style.textContent = escapeStyleText(css);
    link.replaceWith(style);
  }

  for (const styleNode of Array.from(doc.querySelectorAll('style'))) {
    const raw = styleNode.textContent ?? '';
    if (!/url\s*\(/i.test(raw)) continue;
    styleNode.textContent = escapeStyleText(await inlineCssUrls(raw, pagePath, context));
  }

  for (const el of Array.from(doc.querySelectorAll('[style]'))) {
    const raw = el.getAttribute('style');
    if (!raw || !/url\s*\(/i.test(raw)) continue;
    el.setAttribute('style', await inlineCssUrls(raw, pagePath, context));
  }
}

async function processMedia(doc: Document, pagePath: string, context: ExportContext): Promise<void> {
  for (const img of Array.from(doc.querySelectorAll('img'))) {
    await inlineElementAttr(img, 'src', pagePath, context);
    const srcset = img.getAttribute('srcset');
    if (srcset) img.setAttribute('srcset', await inlineSrcset(srcset, pagePath, context));
  }
  for (const source of Array.from(doc.querySelectorAll('picture source, video source, audio source'))) {
    await inlineElementAttr(source, 'src', pagePath, context);
    const srcset = source.getAttribute('srcset');
    if (srcset) source.setAttribute('srcset', await inlineSrcset(srcset, pagePath, context));
  }
  for (const video of Array.from(doc.querySelectorAll('video'))) {
    await inlineElementAttr(video, 'src', pagePath, context);
    await inlineElementAttr(video, 'poster', pagePath, context);
  }
  for (const media of Array.from(doc.querySelectorAll('audio, track'))) {
    await inlineElementAttr(media, 'src', pagePath, context);
  }
  for (const obj of Array.from(doc.querySelectorAll('object[data]'))) {
    await inlineElementAttr(obj, 'data', pagePath, context);
  }
  for (const svgEl of Array.from(doc.querySelectorAll('use, image'))) {
    await inlineElementAttr(svgEl, 'href', pagePath, context);
    await inlineElementAttr(svgEl, 'xlink:href', pagePath, context);
  }
  for (const link of Array.from(doc.querySelectorAll('link[href]'))) {
    const rel = (link.getAttribute('rel') ?? '').toLowerCase();
    if (/\bstylesheet\b/.test(rel)) continue;
    if (/\bicon\b|\bshortcut\b|\bapple-touch-icon\b|\bmanifest\b/.test(rel)) {
      await inlineElementAttr(link, 'href', pagePath, context);
    }
  }
}

async function processScripts(doc: Document, pagePath: string, context: ExportContext): Promise<void> {
  for (const node of Array.from(doc.querySelectorAll('script'))) {
    const typeAttr = (node.getAttribute('type') ?? '').trim().toLowerCase();
    if (typeAttr && typeAttr !== 'module' && !/javascript|ecmascript/.test(typeAttr)) continue;
    const isModule = typeAttr === 'module';
    const src = node.getAttribute('src');

    if (!src) {
      if (isModule && node.textContent) {
        const inlineDeps = resolveInlineModuleDependencies(node.textContent, pagePath, context.byPath);
        if (inlineDeps.modules.length > 0) {
          const resolved = new Map<string, string>();
          for (const unit of inlineDeps.modules) {
            resolved.set(unit.path, moduleDataUrl(unit, resolved));
          }
          let code = node.textContent;
          for (const rw of [...inlineDeps.rewrites].sort((a, b) => b.start - a.start)) {
            const target = resolved.get(rw.resolvedPath);
            if (!target) continue;
            code = `${code.slice(0, rw.start)}${target}${code.slice(rw.end)}`;
          }
          node.textContent = escapeScriptText(code);
        }
      }
      continue;
    }

    const path = localPath(src, pagePath);
    const jsFile = path ? context.byPath.get(path) : null;
    if (!jsFile || !isScriptLanguage(jsFile.language)) continue;

    if (isModule) {
      const graph = resolveEsModuleGraph(jsFile, context.byPath);
      const url = buildModuleGraphUrl(graph.modules, jsFile.path);
      if (!url) continue;
      const inline = doc.createElement('script');
      inline.type = 'module';
      inline.textContent = escapeScriptText(
        `import ${JSON.stringify(url)};`,
      );
      node.replaceWith(inline);
      continue;
    }

    const transpiled = transpileSource(jsFile.content, jsFile.language, jsFile.path);
    const inline = doc.createElement('script');
    inline.textContent = escapeScriptText(`${transpiled.code}\n//# sourceURL=${jsFile.path}`);
    node.replaceWith(inline);
  }
}

/**
 * Build one self-contained HTML file for the project's entry page:
 * stylesheets, scripts, modules and local assets are inlined as data URLs.
 */
export async function buildStandaloneHtml(
  workspace: ProjectWorkspace,
  assets: Record<string, ProjectAssetMeta> | ProjectAssetMeta[],
  resolveBlob: (assetId: string) => Promise<Blob | null> = getAssetBlob,
): Promise<StandaloneExportResult> {
  if (typeof DOMParser === 'undefined') {
    throw new Error('DOMParser is not available in this environment.');
  }
  const page = pickEntryPage(workspace);
  if (!page) throw new Error('No HTML page to export.');

  const byPath = new Map<string, ProjectFile>();
  for (const file of Object.values(workspace.files)) byPath.set(file.path, file);
  const assetByPath = new Map<string, ProjectAssetMeta>();
  for (const asset of Array.isArray(assets) ? assets : Object.values(assets)) {
    assetByPath.set(asset.path, asset);
  }

  const context: ExportContext = {
    byPath,
    assetByPath,
    resolveBlob,
    cache: new Map(),
    missing: new Set(),
  };

  const doc = new DOMParser().parseFromString(page.content || '<!DOCTYPE html><html><head></head><body></body></html>', 'text/html');
  doc.querySelectorAll('[data-code-compiler]').forEach((node) => node.remove());
  ensureHeadMetadata(doc);

  await processStylesheets(doc, page.path, context);
  await processMedia(doc, page.path, context);
  await processScripts(doc, page.path, context);

  return {
    html: `${serializeDoctype(doc)}\n${doc.documentElement.outerHTML}`,
    missing: [...context.missing],
  };
}

export function standaloneFileName(projectName?: string): string {
  const base = (projectName ?? 'project')
    .trim()
    .replace(/[<>:"/\\|?*]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${base || 'project'}.html`;
}

export async function exportStandaloneHtml(
  workspace: ProjectWorkspace,
  assets: Record<string, ProjectAssetMeta> | ProjectAssetMeta[],
  projectName?: string,
): Promise<{ filename: string; missing: string[] }> {
  const { html, missing } = await buildStandaloneHtml(workspace, assets);
  const filename = standaloneFileName(projectName);
  downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), filename);
  return { filename, missing };
}
