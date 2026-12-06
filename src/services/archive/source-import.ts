import type { ImportCandidate, ImportResult, ProjectLanguage } from '@/types';
import {
  classifyProjectLanguage,
  normalizeProjectPath,
  projectBasename,
  resolveProjectReference,
} from '@/services/project/project-paths';

export const ZIP_LIMITS = {
  maxCompressedBytes: 15 * 1024 * 1024,
  maxEntries: 600,
  maxDecompressedBytes: 25 * 1024 * 1024,
  maxSourceFileBytes: 2 * 1024 * 1024,
} as const;

const IGNORED_BASENAMES = new Set(['.ds_store', 'thumbs.db', 'desktop.ini']);
const IGNORED_DIRECTORIES = new Set(['__macosx', 'node_modules', '.git']);

export class ZipImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ZipImportError';
  }
}

export function classifyExtension(path: string): ProjectLanguage | null {
  return classifyProjectLanguage(path);
}

export function isIgnoredArchivePath(path: string): boolean {
  const normalized = path.replace(/\\/g, '/');
  if (normalized.endsWith('/')) return true;
  const segments = normalized.split('/');
  if (segments.some((segment) => IGNORED_DIRECTORIES.has(segment.toLowerCase()))) return true;
  const base = (segments[segments.length - 1] ?? '').toLowerCase();
  if (IGNORED_BASENAMES.has(base)) return true;
  if (base.startsWith('._')) return true;
  return false;
}

export function isUnsafeArchivePath(path: string): boolean {
  const normalized = path.replace(/\\/g, '/');
  if (normalized.startsWith('/') || /^[a-z]:/i.test(normalized) || normalized.includes('\u0000')) {
    return true;
  }
  return normalized.split('/').some((segment) => segment === '..');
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

function entryRank(candidate: ImportCandidate): [number, number, string] {
  const base = projectBasename(candidate.path).toLowerCase();
  const nameRank = base === 'index.html' ? 0 : base === 'index.htm' ? 1 : 2;
  return [nameRank, candidate.path.split('/').length, candidate.path.toLowerCase()];
}

export function compareImportCandidates(a: ImportCandidate, b: ImportCandidate): number {
  if (a.language === 'html' && b.language !== 'html') return -1;
  if (b.language === 'html' && a.language !== 'html') return 1;
  const rankA = entryRank(a);
  const rankB = entryRank(b);
  return rankA[0] - rankB[0] || rankA[1] - rankB[1] || rankA[2].localeCompare(rankB[2]);
}

export function suggestEntryFile(files: ImportCandidate[]): string | null {
  const html = files.filter((file) => file.language === 'html');
  if (html.length === 0) return null;
  return [...html].sort(compareImportCandidates)[0]?.path ?? null;
}

interface HtmlReference {
  path: string;
  kind: 'style' | 'script';
}

function collectHtmlReferences(html: string): HtmlReference[] {
  const references: HtmlReference[] = [];
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    for (const node of Array.from(doc.querySelectorAll('link[rel~="stylesheet"][href]'))) {
      references.push({ path: node.getAttribute('href') ?? '', kind: 'style' });
    }
    for (const node of Array.from(doc.querySelectorAll('script[src]'))) {
      references.push({ path: node.getAttribute('src') ?? '', kind: 'script' });
    }
    return references;
  }
  for (const match of html.matchAll(/<link\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi)) {
    if (!/rel\s*=/i.test(match[0]) || /stylesheet/i.test(match[0])) {
      references.push({ path: match[1] ?? match[2] ?? '', kind: 'style' });
    }
  }
  for (const match of html.matchAll(/<script\b[^>]*\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    references.push({ path: match[1] ?? match[2] ?? '', kind: 'script' });
  }
  return references;
}

/**
 * Strip a single common outer directory segment when importing a folder
 * (e.g. "website/index.html" + "website/css/main.css" -> "index.html" + "css/main.css").
 */
export function stripCommonRootFolder(paths: string[]): string[] {
  if (paths.length === 0) return paths;
  const firstSegments = paths.map((path) => {
    const slash = path.indexOf('/');
    return slash > 0 ? path.slice(0, slash) : null;
  });
  const root = firstSegments[0];
  if (!root || !firstSegments.every((segment) => segment === root)) {
    return paths;
  }
  return paths.map((path) => path.slice(root.length + 1));
}

/**
 * Build the final import result from decoded files.
 */
export function finalizeImport(
  files: ImportCandidate[],
  warnings: string[],
  ignoredCount: number,
  archiveName: string,
): ImportResult {
  const sorted = [...files].sort(compareImportCandidates);
  if (sorted.length === 0) {
    throw new ZipImportError(
      warnings[0] ?? 'No supported HTML, CSS, JavaScript, JSON, or Markdown files were found.',
    );
  }

  const html = sorted.filter((file) => file.language === 'html');
  if (html.length > 1) {
    warnings.push('Multiple HTML pages found. Choose the entry page in the import dialog.');
  }
  const suggestedEntry = suggestEntryFile(sorted);
  if (suggestedEntry) {
    const entry = sorted.find((file) => file.path === suggestedEntry);
    const paths = new Set(sorted.map((file) => file.path));
    const missing = new Set<string>();
    for (const reference of entry ? collectHtmlReferences(entry.content) : []) {
      const resolved = resolveProjectReference(reference.path, suggestedEntry);
      if (resolved && !paths.has(resolved)) missing.add(resolved);
    }
    if (missing.size > 0) {
      warnings.push(
        `Local ${missing.size === 1 ? 'reference' : 'references'} not included in the import: ${[...missing]
          .slice(0, 3)
          .join(', ')}${missing.size > 3 ? '…' : ''}.`,
      );
    }
  } else {
    warnings.push('No HTML entry page found. Add one to preview the project.');
  }

  return { files: sorted, suggestedEntry, warnings, ignoredCount, archiveName };
}

export async function parseSourceFiles(
  files: File[],
  folder: boolean,
  signal: AbortSignal,
): Promise<ImportResult> {
  if (files.length > ZIP_LIMITS.maxEntries) throw new ZipImportError('Select at most 600 files.');
  const rawPaths = files.map((file) =>
    (folder ? file.webkitRelativePath || file.name : file.name).replace(/\\/g, '/'),
  );
  const resolvedPaths = folder ? stripCommonRootFolder(rawPaths) : rawPaths;

  const candidates: ImportCandidate[] = [];
  const warnings: string[] = [];
  const seen = new Set<string>();
  let ignored = 0;
  let total = 0;

  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const rawPath = resolvedPaths[index] ?? file.name;
    signal.throwIfAborted();
    if (isIgnoredArchivePath(rawPath) || isUnsafeArchivePath(rawPath)) {
      ignored += 1;
      continue;
    }
    let path: string;
    try {
      path = normalizeProjectPath(rawPath);
    } catch {
      ignored += 1;
      continue;
    }
    const language = classifyExtension(path);
    if (!language) {
      ignored += 1;
      continue;
    }
    if (seen.has(path)) throw new ZipImportError(`Duplicate source path: ${path}.`);
    seen.add(path);
    if (file.size > ZIP_LIMITS.maxSourceFileBytes) {
      throw new ZipImportError(`${path} exceeds the 2 MB source file limit.`);
    }
    total += file.size;
    if (total > ZIP_LIMITS.maxDecompressedBytes) {
      throw new ZipImportError('Selected sources exceed the 25 MB limit.');
    }
    let content: string;
    try {
      content = decodeSource(new Uint8Array(await file.arrayBuffer()));
    } catch {
      throw new ZipImportError(`Could not read ${path} as UTF-8 text.`);
    }
    signal.throwIfAborted();
    if (looksBinary(content)) throw new ZipImportError(`${path} contains binary data.`);
    candidates.push({
      path,
      name: projectBasename(path),
      content,
      language,
      size: file.size,
      origin: folder ? 'folder' : 'file',
    });
  }
  return finalizeImport(candidates, warnings, ignored, folder ? 'Project folder' : 'Source files');
}
