import JSZip from 'jszip';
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
  const clean = path.split(/[?#]/, 1)[0] ?? '';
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
  if (segments.some((segment) => segment === '__MACOSX')) return true;
  const base = (segments[segments.length - 1] ?? '').toLowerCase();
  if (IGNORED_BASENAMES.has(base)) return true;
  if (base.startsWith('._')) return true;
  return false;
}

export function isUnsafeArchivePath(path: string): boolean {
  const normalized = path.replace(/\\/g, '/');
  if (normalized.startsWith('/')) return true;
  return normalized.split('/').some((segment) => segment === '..');
}

const HTML_PRIORITY = ['index.html', 'index.htm'];
const CSS_PRIORITY = ['style.css', 'styles.css', 'main.css'];
const JS_PRIORITY = ['script.js', 'main.js', 'app.js'];

function sortCandidates(id: SourceFileId, candidates: ImportCandidate[]): ImportCandidate[] {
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
    return a.path.localeCompare(b.path);
  });
}

function decodeSource(bytes: Uint8Array): string {
  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  return text.replace(/^\uFEFF/, '');
}

function looksBinary(text: string): boolean {
  if (text.includes('\u0000')) return true;
  let replacement = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (text.charCodeAt(index) === 0xfffd) replacement += 1;
  }
  return text.length > 0 && replacement / text.length > 0.02;
}

export async function parseProjectZip(file: File): Promise<ImportResult> {
  if (file.size > ZIP_LIMITS.maxCompressedBytes) {
    throw new ZipImportError(
      `Archive is too large. The maximum compressed size is ${Math.round(
        ZIP_LIMITS.maxCompressedBytes / (1024 * 1024),
      )} MB.`,
    );
  }

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new ZipImportError('The file is not a valid ZIP archive.');
  }

  const entries = Object.values(zip.files).filter((entry) => !entry.dir);
  if (entries.length > ZIP_LIMITS.maxEntries) {
    throw new ZipImportError(
      `Archive contains ${entries.length} entries. The maximum is ${ZIP_LIMITS.maxEntries}.`,
    );
  }

  const warnings: string[] = [];
  const candidates: Record<SourceFileId, ImportCandidate[]> = { html: [], css: [], js: [] };
  let ignoredCount = 0;
  let totalBytes = 0;
  let unsafeCount = 0;
  let binaryCount = 0;

  for (const entry of entries) {
    const path = entry.name;
    if (isUnsafeArchivePath(path)) {
      unsafeCount += 1;
      continue;
    }
    if (isIgnoredArchivePath(path) || entry.dir) {
      ignoredCount += 1;
      continue;
    }
    const id = classifyExtension(path);
    if (!id) {
      ignoredCount += 1;
      continue;
    }

    try {
      const bytes = await entry.async('uint8array');
      totalBytes += bytes.byteLength;
      if (totalBytes > ZIP_LIMITS.maxDecompressedBytes) {
        throw new ZipImportError(
          `Archive expands beyond the ${Math.round(
            ZIP_LIMITS.maxDecompressedBytes / (1024 * 1024),
          )} MB safety limit.`,
        );
      }
      if (bytes.byteLength > ZIP_LIMITS.maxSourceFileBytes) {
        warnings.push(`${path} was skipped because it exceeds the per-file size limit.`);
        ignoredCount += 1;
        continue;
      }
      const content = decodeSource(bytes);
      if (looksBinary(content)) {
        binaryCount += 1;
        ignoredCount += 1;
        continue;
      }
      const segments = path.replace(/\\/g, '/').split('/');
      candidates[id].push({
        path,
        name: segments[segments.length - 1] ?? path,
        content,
      });
    } catch (error) {
      if (error instanceof ZipImportError) throw error;
      warnings.push(`${path} could not be read and was skipped.`);
    }
  }

  if (unsafeCount > 0) {
    warnings.push(`${unsafeCount} archive ${unsafeCount === 1 ? 'entry was' : 'entries were'} ignored because the path was unsafe.`);
  }
  if (binaryCount > 0) {
    warnings.push(`${binaryCount} file${binaryCount === 1 ? '' : 's'} with a source extension contained binary data and ${binaryCount === 1 ? 'was' : 'were'} ignored.`);
  }

  candidates.html = sortCandidates('html', candidates.html);
  candidates.css = sortCandidates('css', candidates.css);
  candidates.js = sortCandidates('js', candidates.js);

  const suggested: Record<SourceFileId, string | null> = {
    html: candidates.html[0]?.path ?? null,
    css: candidates.css[0]?.path ?? null,
    js: candidates.js[0]?.path ?? null,
  };

  for (const id of ['html', 'css', 'js'] as SourceFileId[]) {
    if (candidates[id].length === 0) {
      warnings.push(
        `No ${id === 'html' ? 'HTML' : id === 'css' ? 'CSS' : 'JavaScript'} source file was found in the archive.`,
      );
    } else if (candidates[id].length > 1) {
      warnings.push(
        `Multiple ${id === 'html' ? 'HTML' : id === 'css' ? 'CSS' : 'JavaScript'} files were found. Choose one in the mapping dialog.`,
      );
    }
  }

  if (candidates.html.length === 0 && candidates.css.length === 0 && candidates.js.length === 0) {
    throw new ZipImportError('No supported HTML, CSS, or JavaScript files were found in the archive.');
  }

  return {
    candidates,
    suggested,
    warnings,
    ignoredCount,
    archiveName: file.name,
  };
}

function stripExternal(value: string): string {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value) ? value : '';
}

function matchesLocalReference(value: string, originalPath: string): boolean {
  if (stripExternal(value)) return false;
  const clean = value.trim().replace(/^\.\//, '').replace(/^\//, '').split(/[?#]/, 1)[0] ?? '';
  const original = originalPath.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\//, '');
  const originalBase = original.split('/').pop() ?? original;
  const valueBase = clean.split('/').pop() ?? clean;
  return clean.toLowerCase() === original.toLowerCase() || valueBase.toLowerCase() === originalBase.toLowerCase();
}

export function normalizeHtmlReferences(
  html: string,
  cssPath: string | null,
  jsPath: string | null,
): string {
  let result = html;
  if (cssPath) {
    result = result.replace(
      /(<link\b[^>]*\bhref\s*=\s*)(["'])([^"']*)\2/gi,
      (match, prefix: string, quote: string, value: string) =>
        matchesLocalReference(value, cssPath) ? `${prefix}${quote}style.css${quote}` : match,
    );
  }
  if (jsPath) {
    result = result.replace(
      /(<script\b[^>]*\bsrc\s*=\s*)(["'])([^"']*)\2/gi,
      (match, prefix: string, quote: string, value: string) =>
        matchesLocalReference(value, jsPath) ? `${prefix}${quote}script.js${quote}` : match,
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
    output.html = normalizeHtmlReferences(output.html, cssPath, jsPath);
  }

  return output;
}
