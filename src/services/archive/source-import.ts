import type { ImportCandidate, ImportResult, SourceFileId } from '@/types';

export const ZIP_LIMITS = {
  maxCompressedBytes: 15 * 1024 * 1024,
  maxEntries: 600,
  maxDecompressedBytes: 25 * 1024 * 1024,
  maxSourceFileBytes: 2 * 1024 * 1024,
} as const;

const IGNORED_BASENAMES = new Set(['.ds_store', 'thumbs.db', 'desktop.ini']);

export class ZipImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ZipImportError';
  }
}

export function classifyExtension(path: string): SourceFileId | null {
  const clean = path;
  const lower = clean.toLowerCase();
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html';
  if (lower.endsWith('.css')) return 'css';
  if (lower.endsWith('.js')) return 'js';
  return null;
}

export function isIgnoredArchivePath(path: string): boolean {
  const normalized = path.replace(/\\/g, '/');
  if (normalized.endsWith('/')) return true;
  const segments = normalized.split('/');
  if (segments.some((segment) => ['__macosx', 'node_modules', '.git'].includes(segment.toLowerCase()))) return true;
  const base = (segments[segments.length - 1] ?? '').toLowerCase();
  if (IGNORED_BASENAMES.has(base)) return true;
  if (base.startsWith('._')) return true;
  return false;
}

export function isUnsafeArchivePath(path: string): boolean {
  const normalized = path.replace(/\\/g, '/');
  if (normalized.startsWith('/') || /^[a-z]:/i.test(normalized) || normalized.includes('\u0000')) return true;
  return normalized.split('/').some((segment) => segment === '..');
}

const HTML_PRIORITY = ['index.html', 'index.htm'];
const CSS_PRIORITY = ['style.css', 'styles.css', 'main.css'];
const JS_PRIORITY = ['script.js', 'main.js', 'app.js'];

export function sortCandidates(id: SourceFileId, candidates: ImportCandidate[]): ImportCandidate[] {
  const priority = id === 'html' ? HTML_PRIORITY : id === 'css' ? CSS_PRIORITY : JS_PRIORITY;
  return [...candidates].sort((a, b) => {
    const aBase = a.name.toLowerCase();
    const bBase = b.name.toLowerCase();
    const aPriority = priority.indexOf(aBase);
    const bPriority = priority.indexOf(bBase);
    if (aPriority !== -1 || bPriority !== -1) {
      if (aPriority === -1) return 1;
      if (bPriority === -1) return -1;
      if (aPriority !== bPriority) return aPriority - bPriority;
    }
    return a.path.split('/').length - b.path.split('/').length || a.path.localeCompare(b.path);
  });
}

export function decodeSource(bytes: Uint8Array): string {
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

export function looksBinary(text: string): boolean {
  if (text.includes('\u0000')) return true;
  let replacement = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (text.charCodeAt(index) === 0xfffd) replacement += 1;
  }
  return text.length > 0 && replacement / text.length > 0.02;
}

export function finalizeImport(
  candidates: ImportResult['candidates'], warnings: string[], ignoredCount: number, archiveName: string,
): ImportResult {
  for (const id of ['html', 'css', 'js'] as const) {
    candidates[id] = sortCandidates(id, candidates[id]);
    if (candidates[id].length > 1) warnings.push(`Multiple ${id.toUpperCase()} candidates. Choose one in the mapping.`);
  }
  const html = candidates.html[0];
  const suggested: ImportResult['suggested'] = { html: html?.path ?? null, css: null, js: null };
  const doc = html && typeof DOMParser !== 'undefined' ? new DOMParser().parseFromString(html.content, 'text/html') : null;
  for (const id of ['css', 'js'] as const) {
    const refs = Array.from(doc?.querySelectorAll(id === 'css' ? 'link[rel~="stylesheet"][href]' : 'script[src]') ?? []);
    const paths = refs.map((node) => resolveReference(node.getAttribute(id === 'css' ? 'href' : 'src') ?? '', html?.path ?? ''));
    const matches = candidates[id].filter((candidate) => paths.includes(candidate.path));
    suggested[id] = (matches.length === 1 ? matches[0] : candidates[id][0])?.path ?? null;
    if (paths.some((path) => path !== null && !candidates[id].some((candidate) => candidate.path === path)) || matches.length > 1) {
      warnings.push(`Some local ${id.toUpperCase()} references may not resolve in the three-file workspace.`);
    }
  }
  if (doc?.querySelector('img[src], source[src], script[type="module"]')) {
    warnings.push('Local assets and module dependencies are not bundled.');
  }
  if (!Object.values(candidates).some((group) => group.length)) {
    throw new ZipImportError(warnings[0] ?? 'No supported HTML, CSS, or JavaScript files were found.');
  }
  return { candidates, suggested, warnings, ignoredCount, archiveName };
}

export async function parseSourceFiles(files: File[], folder: boolean, signal: AbortSignal): Promise<ImportResult> {
  if (files.length > ZIP_LIMITS.maxEntries) throw new ZipImportError('Select at most 600 files.');
  const candidates: ImportResult['candidates'] = { html: [], css: [], js: [] };
  const warnings: string[] = [];
  const seen = new Set<string>();
  let ignored = 0;
  let total = 0;
  for (const file of files) {
    signal.throwIfAborted();
    const path = (folder ? file.webkitRelativePath || file.name : file.name).replace(/\\/g, '/');
    const id = classifyExtension(path);
    if (!id || isIgnoredArchivePath(path) || isUnsafeArchivePath(path)) { ignored += 1; continue; }
    if (seen.has(path)) throw new ZipImportError(`Duplicate source path: ${path}.`);
    seen.add(path);
    if (file.size > ZIP_LIMITS.maxSourceFileBytes) throw new ZipImportError(`${path} exceeds the 2 MB source file limit.`);
    total += file.size;
    if (total > ZIP_LIMITS.maxDecompressedBytes) throw new ZipImportError('Selected sources exceed the 25 MB limit.');
    let content: string;
    try {
      content = decodeSource(new Uint8Array(await file.arrayBuffer()));
    } catch {
      throw new ZipImportError(`Could not read ${path} as UTF-8 text.`);
    }
    signal.throwIfAborted();
    if (looksBinary(content)) throw new ZipImportError(`${path} contains binary data.`);
    candidates[id].push({ path, name: file.name, content, size: file.size, origin: folder ? 'folder' : 'file' });
  }
  return finalizeImport(candidates, warnings, ignored, folder ? 'Project folder' : 'Source files');
}

function stripExternal(value: string): string {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value) ? value : '';
}

function resolveReference(value: string, htmlPath: string): string | null {
  if (stripExternal(value.trim())) return null;
  const raw = value.trim().split(/[?#]/, 1)[0] ?? '';
  if (!raw) return null;
  let path: string;
  try { path = decodeURI(raw); } catch { return null; }
  const parts = path.startsWith('/') ? htmlPath.split('/').slice(0, 1) : htmlPath.split('/').slice(0, -1);
  if (path.startsWith('/') && !htmlPath.includes('/')) parts.length = 0;
  for (const part of path.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (!parts.length) return null;
      parts.pop();
    } else parts.push(part);
  }
  return parts.join('/');
}

function matchesLocalReference(value: string, originalPath: string, htmlPath: string): boolean {
  const path = resolveReference(value, htmlPath);
  // Older callers without an HTML path use a project-relative path.
  return path === originalPath || (!htmlPath && path !== null && originalPath.endsWith('/' + path));
}

export function normalizeHtmlReferences(
  html: string,
  cssPath: string | null,
  jsPath: string | null,
  htmlPath = '',
): string {
  let result = html;
  if (cssPath) {
    result = result.replace(
      /(<link\b[^>]*\bhref\s*=\s*)(["'])([^"']*)\2/gi,
      (match, prefix: string, quote: string, value: string) =>
        matchesLocalReference(value, cssPath, htmlPath) ? `${prefix}${quote}style.css${value.match(/[?#].*$/)?.[0] ?? ''}${quote}` : match,
    );
  }
  if (jsPath) {
    result = result.replace(
      /(<script\b[^>]*\bsrc\s*=\s*)(["'])([^"']*)\2/gi,
      (match, prefix: string, quote: string, value: string) =>
        matchesLocalReference(value, jsPath, htmlPath) ? `${prefix}${quote}script.js${value.match(/[?#].*$/)?.[0] ?? ''}${quote}` : match,
    );
  }
  return result;
}

export function buildImportedSources(
  result: ImportResult,
  mapping: Record<SourceFileId, string | 'keep' | 'clear'>,
): Partial<Record<SourceFileId, string>> {
  const output: Partial<Record<SourceFileId, string>> = {};
  for (const id of ['html', 'css', 'js'] as SourceFileId[]) {
    const choice = mapping[id];
    if (choice === 'keep') continue;
    if (choice === 'clear') {
      output[id] = '';
      continue;
    }
    const candidate = result.candidates[id].find((item) => item.path === choice);
    if (!candidate) continue;
    output[id] = candidate.content;
  }

  if (output.html !== undefined) {
    const cssChoice = mapping.css;
    const jsChoice = mapping.js;
    const cssPath =
      cssChoice === 'keep' || cssChoice === 'clear'
        ? null
        : result.candidates.css.find((item) => item.path === cssChoice)?.path ?? null;
    const jsPath =
      jsChoice === 'keep' || jsChoice === 'clear'
        ? null
        : result.candidates.js.find((item) => item.path === jsChoice)?.path ?? null;
    output.html = normalizeHtmlReferences(output.html, cssPath, jsPath, mapping.html);
  }

  return output;
}
