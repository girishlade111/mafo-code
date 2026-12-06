import type {
  AssetCategory,
  ImportAssetCandidate,
  ImportCandidate,
  ImportResult,
  ProjectLanguage,
} from '@/types';
import {
  classifyProjectAsset,
  classifyProjectLanguage,
  normalizeProjectPath,
  projectBasename,
  projectExtension,
  resolveProjectReference,
} from '@/services/project/project-paths';

export const ZIP_LIMITS = {
  maxCompressedBytes: 50 * 1024 * 1024, // 50 MiB
  maxEntries: 1000,
  maxDecompressedBytes: 100 * 1024 * 1024, // 100 MiB
  maxSourceFileBytes: 5 * 1024 * 1024, // 5 MiB
  maxImageOrFontAssetBytes: 20 * 1024 * 1024, // 20 MiB
  maxMediaAssetBytes: 50 * 1024 * 1024, // 50 MiB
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

export function maxBytesForAssetCategory(category: AssetCategory): number {
  return category === 'video' || category === 'audio'
    ? ZIP_LIMITS.maxMediaAssetBytes
    : ZIP_LIMITS.maxImageOrFontAssetBytes;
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

function startsWithBytes(bytes: Uint8Array, prefix: number[]): boolean {
  if (bytes.length < prefix.length) return false;
  for (let i = 0; i < prefix.length; i += 1) {
    if (bytes[i] !== prefix[i]) return false;
  }
  return true;
}

function asciiAt(bytes: Uint8Array, offset: number, expected: string): boolean {
  if (bytes.length < offset + expected.length) return false;
  for (let i = 0; i < expected.length; i += 1) {
    if (bytes[offset + i] !== expected.charCodeAt(i)) return false;
  }
  return true;
}

/**
 * Validate asset binary/SVG signatures so misnamed or empty files are caught early
 * without relying solely on browser-supplied MIME types.
 */
export function validateAssetSignature(bytes: Uint8Array, path: string): boolean {
  if (bytes.byteLength === 0) return false;
  const ext = projectExtension(path);
  switch (ext) {
    case '.svg': {
      try {
        const text = decodeSource(bytes.slice(0, Math.min(bytes.length, 65_536)));
        return !text.includes('\u0000') && /<svg\b/i.test(text);
      } catch {
        return false;
      }
    }
    case '.png':
      return startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case '.jpg':
    case '.jpeg':
      return startsWithBytes(bytes, [0xff, 0xd8, 0xff]);
    case '.gif':
      return asciiAt(bytes, 0, 'GIF87a') || asciiAt(bytes, 0, 'GIF89a');
    case '.webp':
      return asciiAt(bytes, 0, 'RIFF') && asciiAt(bytes, 8, 'WEBP');
    case '.ico':
      return (
        startsWithBytes(bytes, [0x00, 0x00, 0x01, 0x00]) ||
        startsWithBytes(bytes, [0x00, 0x00, 0x02, 0x00])
      );
    case '.avif':
      return asciiAt(bytes, 4, 'ftyp');
    case '.woff':
      return asciiAt(bytes, 0, 'wOFF');
    case '.woff2':
      return asciiAt(bytes, 0, 'wOF2');
    case '.ttf':
      return (
        startsWithBytes(bytes, [0x00, 0x01, 0x00, 0x00]) ||
        asciiAt(bytes, 0, 'true') ||
        asciiAt(bytes, 0, 'typ1')
      );
    case '.otf':
      return asciiAt(bytes, 0, 'OTTO');
    case '.mp4':
    case '.m4a':
      return asciiAt(bytes, 4, 'ftyp');
    case '.webm':
      return startsWithBytes(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
    case '.wav':
      return asciiAt(bytes, 0, 'RIFF') && asciiAt(bytes, 8, 'WAVE');
    case '.ogg':
      return asciiAt(bytes, 0, 'OggS');
    case '.mp3':
      return (
        asciiAt(bytes, 0, 'ID3') ||
        (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
      );
    default:
      return false;
  }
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
}

function collectHtmlReferences(html: string): HtmlReference[] {
  const references: HtmlReference[] = [];
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    for (const node of Array.from(doc.querySelectorAll('link[rel~="stylesheet"][href]'))) {
      references.push({ path: node.getAttribute('href') ?? '' });
    }
    for (const node of Array.from(doc.querySelectorAll('script[src]'))) {
      references.push({ path: node.getAttribute('src') ?? '' });
    }
    for (const node of Array.from(doc.querySelectorAll('img[src], video[src], audio[src]'))) {
      references.push({ path: node.getAttribute('src') ?? '' });
    }
    return references;
  }
  for (const match of html.matchAll(/<link\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi)) {
    if (!/rel\s*=/i.test(match[0]) || /stylesheet/i.test(match[0])) {
      references.push({ path: match[1] ?? match[2] ?? '' });
    }
  }
  for (const match of html.matchAll(/<script\b[^>]*\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    references.push({ path: match[1] ?? match[2] ?? '' });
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

export function detectCommonRootName(paths: string[]): string | null {
  if (paths.length === 0) return null;
  const firstSegments = paths.map((path) => {
    const slash = path.indexOf('/');
    return slash > 0 ? path.slice(0, slash) : null;
  });
  const root = firstSegments[0];
  if (!root || !firstSegments.every((segment) => segment === root)) return null;
  return root;
}

export function deriveProjectNameFromArchive(archiveName: string, fallback = 'Imported Project'): string {
  const cleaned = archiveName.replace(/\.zip$/i, '').trim();
  return cleaned || fallback;
}

/**
 * Build the final import result from decoded source files and binary/vector assets.
 */
export function finalizeImport(
  files: ImportCandidate[],
  assets: ImportAssetCandidate[],
  warnings: string[],
  ignoredCount: number,
  archiveName: string,
  proposedProjectName?: string,
): ImportResult {
  const sortedFiles = [...files].sort(compareImportCandidates);
  const sortedAssets = [...assets].sort((a, b) => a.path.localeCompare(b.path));
  if (sortedFiles.length === 0 && sortedAssets.length === 0) {
    throw new ZipImportError(
      warnings[0] ?? 'No supported HTML, CSS, JavaScript, JSON, Markdown, or asset files were found.',
    );
  }

  const html = sortedFiles.filter((file) => file.language === 'html');
  if (html.length > 1) {
    warnings.push('Multiple HTML pages found. Choose the entry page in the import dialog.');
  }
  const suggestedEntry = suggestEntryFile(sortedFiles);
  if (suggestedEntry) {
    const entry = sortedFiles.find((file) => file.path === suggestedEntry);
    const paths = new Set([
      ...sortedFiles.map((file) => file.path),
      ...sortedAssets.map((asset) => asset.path),
    ]);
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
  } else if (sortedFiles.length > 0) {
    warnings.push('No HTML entry page found. Add one to preview the project.');
  }

  return {
    files: sortedFiles,
    assets: sortedAssets,
    suggestedEntry,
    warnings,
    ignoredCount,
    archiveName,
    proposedProjectName:
      proposedProjectName?.trim() || deriveProjectNameFromArchive(archiveName),
  };
}

export async function parseSourceFiles(
  files: File[],
  folder: boolean,
  signal: AbortSignal,
): Promise<ImportResult> {
  if (files.length > ZIP_LIMITS.maxEntries) {
    throw new ZipImportError(`Select at most ${ZIP_LIMITS.maxEntries} entries.`);
  }
  const rawPaths = files.map((file) =>
    (folder ? file.webkitRelativePath || file.name : file.name).replace(/\\/g, '/'),
  );
  const folderRootName = folder ? detectCommonRootName(rawPaths) : null;
  const resolvedPaths = folder ? stripCommonRootFolder(rawPaths) : rawPaths;

  const candidates: ImportCandidate[] = [];
  const assetCandidates: ImportAssetCandidate[] = [];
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
    const assetSpec = language ? null : classifyProjectAsset(path);
    if (!language && !assetSpec) {
      ignored += 1;
      continue;
    }
    if (seen.has(path)) throw new ZipImportError(`Duplicate project path: ${path}.`);

    if (language) {
      if (file.size > ZIP_LIMITS.maxSourceFileBytes) {
        throw new ZipImportError(
          `${path} exceeds the ${Math.round(ZIP_LIMITS.maxSourceFileBytes / (1024 * 1024))} MB source file limit.`,
        );
      }
      total += file.size;
      if (total > ZIP_LIMITS.maxDecompressedBytes) {
        throw new ZipImportError(
          `Selected files exceed the ${Math.round(ZIP_LIMITS.maxDecompressedBytes / (1024 * 1024))} MB safety limit.`,
        );
      }
      let content: string;
      try {
        content = decodeSource(new Uint8Array(await file.arrayBuffer()));
      } catch {
        throw new ZipImportError(`Could not read ${path} as UTF-8 text.`);
      }
      signal.throwIfAborted();
      if (looksBinary(content)) throw new ZipImportError(`${path} contains binary data.`);
      seen.add(path);
      candidates.push({
        path,
        name: projectBasename(path),
        content,
        language,
        size: file.size,
        origin: folder ? 'folder' : 'file',
      });
      continue;
    }

    if (assetSpec) {
      const limit = maxBytesForAssetCategory(assetSpec.category);
      if (file.size > limit) {
        throw new ZipImportError(
          `${path} exceeds the ${Math.round(limit / (1024 * 1024))} MB ${assetSpec.category} asset limit.`,
        );
      }
      total += file.size;
      if (total > ZIP_LIMITS.maxDecompressedBytes) {
        throw new ZipImportError(
          `Selected files exceed the ${Math.round(ZIP_LIMITS.maxDecompressedBytes / (1024 * 1024))} MB safety limit.`,
        );
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      signal.throwIfAborted();
      if (!validateAssetSignature(bytes, path)) {
        warnings.push(`${path} was skipped because its file signature is empty or invalid.`);
        ignored += 1;
        continue;
      }
      seen.add(path);
      const blob = new Blob([bytes], { type: assetSpec.mimeType });
      assetCandidates.push({
        path,
        name: projectBasename(path),
        category: assetSpec.category,
        mimeType: assetSpec.mimeType,
        byteSize: bytes.byteLength,
        blob,
        origin: folder ? 'folder' : 'file',
      });
    }
  }

  return finalizeImport(
    candidates,
    assetCandidates,
    warnings,
    ignored,
    folder ? folderRootName ?? 'Project folder' : 'Selected files',
    folderRootName ?? 'Imported Project',
  );
}
