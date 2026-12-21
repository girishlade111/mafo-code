import type { AssetCategory, ProjectLanguage } from '@/types';

export const SUPPORTED_SOURCE_EXTENSIONS = [
  '.html',
  '.htm',
  '.css',
  '.js',
  '.mjs',
  '.jsx',
  '.ts',
  '.tsx',
  '.json',
  '.md',
  '.markdown',
] as const;

export const SUPPORTED_ASSET_EXTENSIONS = [
  '.svg',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.gif',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.mp4',
  '.webm',
  '.mp3',
  '.wav',
  '.ogg',
  '.m4a',
] as const;

export const SUPPORTED_EXTENSIONS = [
  ...SUPPORTED_SOURCE_EXTENSIONS,
  ...SUPPORTED_ASSET_EXTENSIONS,
] as const;

const LANGUAGE_BY_EXTENSION: Record<string, ProjectLanguage> = {
  '.html': 'html',
  '.htm': 'html',
  '.css': 'css',
  '.js': 'javascript',
  '.mjs': 'javascript',
  '.jsx': 'jsx',
  '.ts': 'typescript',
  '.tsx': 'tsx',
  '.json': 'json',
  '.md': 'markdown',
  '.markdown': 'markdown',
};

const ASSET_SPEC_BY_EXTENSION: Record<
  string,
  { category: AssetCategory; mimeType: string }
> = {
  '.svg': { category: 'svg', mimeType: 'image/svg+xml' },
  '.png': { category: 'image', mimeType: 'image/png' },
  '.jpg': { category: 'image', mimeType: 'image/jpeg' },
  '.jpeg': { category: 'image', mimeType: 'image/jpeg' },
  '.webp': { category: 'image', mimeType: 'image/webp' },
  '.avif': { category: 'image', mimeType: 'image/avif' },
  '.gif': { category: 'image', mimeType: 'image/gif' },
  '.ico': { category: 'image', mimeType: 'image/x-icon' },
  '.woff': { category: 'font', mimeType: 'font/woff' },
  '.woff2': { category: 'font', mimeType: 'font/woff2' },
  '.ttf': { category: 'font', mimeType: 'font/ttf' },
  '.otf': { category: 'font', mimeType: 'font/otf' },
  '.mp4': { category: 'video', mimeType: 'video/mp4' },
  '.webm': { category: 'video', mimeType: 'video/webm' },
  '.mp3': { category: 'audio', mimeType: 'audio/mpeg' },
  '.wav': { category: 'audio', mimeType: 'audio/wav' },
  '.ogg': { category: 'audio', mimeType: 'audio/ogg' },
  '.m4a': { category: 'audio', mimeType: 'audio/mp4' },
};

export class ProjectPathError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProjectPathError';
  }
}

const INVALID_CHARACTERS = /[<>:"|?*]/;

function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    if (value.charCodeAt(index) <= 0x1f) return true;
  }
  return false;
}

/**
 * Normalize a project path. Keeps filename casing and folder structure.
 * Throws for empty, absolute, traversal, or control-character paths.
 */
export function normalizeProjectPath(raw: string): string {
  if (typeof raw !== 'string') throw new ProjectPathError('A file path is required.');
  const trimmed = raw.trim().replace(/\\/g, '/');
  if (!trimmed) throw new ProjectPathError('A file path is required.');
  if (hasControlCharacter(trimmed) || INVALID_CHARACTERS.test(trimmed)) {
    throw new ProjectPathError('The file path contains characters that are not allowed.');
  }
  if (/^[a-z]:/i.test(trimmed) || trimmed.startsWith('/')) {
    throw new ProjectPathError('Absolute paths are not allowed.');
  }
  if (trimmed.endsWith('/')) {
    throw new ProjectPathError('A file name is required.');
  }
  const segments: string[] = [];
  for (const segment of trimmed.split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') throw new ProjectPathError('Parent folder references are not allowed.');
    segments.push(segment);
  }
  if (segments.length === 0) throw new ProjectPathError('A file path is required.');
  return segments.join('/');
}

export function isSafeProjectPath(raw: string): boolean {
  try {
    normalizeProjectPath(raw);
    return true;
  } catch {
    return false;
  }
}

export function projectExtension(path: string): string {
  const name = projectBasename(path);
  const index = name.lastIndexOf('.');
  return index <= 0 ? '' : name.slice(index).toLowerCase();
}

export function classifyProjectLanguage(path: string): ProjectLanguage | null {
  return LANGUAGE_BY_EXTENSION[projectExtension(path)] ?? null;
}

export function classifyProjectAsset(
  path: string,
): { category: AssetCategory; mimeType: string } | null {
  return ASSET_SPEC_BY_EXTENSION[projectExtension(path)] ?? null;
}

export function isSupportedProjectPath(path: string): boolean {
  return classifyProjectLanguage(path) !== null;
}

export function isSupportedAssetPath(path: string): boolean {
  return classifyProjectAsset(path) !== null;
}

export function isSupportedEntryPath(path: string): boolean {
  return isSupportedProjectPath(path) || isSupportedAssetPath(path);
}

export function projectBasename(path: string): string {
  const normalized = path.replace(/\\/g, '/');
  return normalized.slice(normalized.lastIndexOf('/') + 1);
}

export function projectDirname(path: string): string {
  const normalized = path.replace(/\\/g, '/');
  const index = normalized.lastIndexOf('/');
  return index === -1 ? '' : normalized.slice(0, index);
}

export function joinProjectPath(directory: string, name: string): string {
  if (!directory) return name;
  if (!name) return directory;
  return `${directory.replace(/\/+$/, '')}/${name.replace(/^\/+/, '')}`;
}

export function replaceProjectExtension(path: string, extension: string): string {
  const directory = projectDirname(path);
  const name = projectBasename(path);
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const next = extension.startsWith('.') ? extension : `.${extension}`;
  return joinProjectPath(directory, `${base}${next}`);
}

export function suggestUniqueProjectPath(
  path: string,
  exists: (candidate: string) => boolean,
): string {
  if (!exists(path)) return path;
  const directory = projectDirname(path);
  const name = projectBasename(path);
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const extension = dot > 0 ? name.slice(dot) : '';
  for (let index = 2; index < 10_000; index += 1) {
    const candidate = joinProjectPath(directory, `${base}-${index}${extension}`);
    if (!exists(candidate)) return candidate;
  }
  throw new ProjectPathError('Could not find an available file name.');
}

export type ClassifiedReference =
  | { kind: 'empty' }
  | { kind: 'fragment'; hash: string }
  | { kind: 'external'; url: string }
  | { kind: 'data'; url: string }
  | { kind: 'blob'; url: string }
  | { kind: 'unsafe'; url: string }
  | {
      kind: 'local';
      path: string;
      query: string;
      hash: string;
      isDirectory: boolean;
      isRoot: boolean;
    }
  | { kind: 'escaping'; raw: string };

function decodePathSegments(rawPath: string): string {
  return rawPath
    .split('/')
    .map((segment) => {
      if (!segment) return '';
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    })
    .join('/');
}

/**
 * Split a URL reference into query/hash and classify it safely without touching host routes.
 */
export function classifyReference(reference: string, fromPath: string): ClassifiedReference {
  const trimmed = reference.trim();
  if (!trimmed) return { kind: 'empty' };
  if (trimmed.startsWith('#')) return { kind: 'fragment', hash: trimmed };
  if (/^data:/i.test(trimmed)) return { kind: 'data', url: trimmed };
  if (/^blob:/i.test(trimmed)) return { kind: 'blob', url: trimmed };
  if (/^(?:javascript|vbscript):/i.test(trimmed)) return { kind: 'unsafe', url: trimmed };
  if (/^(?:https?:|mailto:|tel:|sms:|about:|\/\/)/i.test(trimmed)) {
    return { kind: 'external', url: trimmed };
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return { kind: 'unsafe', url: trimmed };
  }

  const hashIndex = trimmed.indexOf('#');
  const hash = hashIndex >= 0 ? trimmed.slice(hashIndex) : '';
  const withoutHash = hashIndex >= 0 ? trimmed.slice(0, hashIndex) : trimmed;
  const queryIndex = withoutHash.indexOf('?');
  const query = queryIndex >= 0 ? withoutHash.slice(queryIndex) : '';
  const rawPathname = (queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash).replace(/\\/g, '/');

  if (!rawPathname) {
    // Query-only or empty-before-hash resolves to the current page.
    return {
      kind: 'local',
      path: fromPath,
      query,
      hash,
      isDirectory: false,
      isRoot: false,
    };
  }

  const isRoot = rawPathname === '/';
  const isDirectory = rawPathname.endsWith('/');
  const decoded = decodePathSegments(rawPathname);
  const stack = decoded.startsWith('/') ? [] : projectDirname(fromPath).split('/').filter(Boolean);

  for (const segment of decoded.split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') {
      if (stack.length === 0) return { kind: 'escaping', raw: trimmed };
      stack.pop();
    } else {
      if (hasControlCharacter(segment) || INVALID_CHARACTERS.test(segment)) {
        return { kind: 'unsafe', url: trimmed };
      }
      stack.push(segment);
    }
  }

  const resolvedPath = stack.join('/');
  return {
    kind: 'local',
    path: resolvedPath,
    query,
    hash,
    isDirectory: isDirectory || resolvedPath === '',
    isRoot,
  };
}

/**
 * Resolve a reference from a file to a project-relative path.
 * Returns null for external, empty, root-only, or escaping references.
 */
export function resolveProjectReference(reference: string, fromPath: string): string | null {
  const classified = classifyReference(reference, fromPath);
  if (classified.kind !== 'local') return null;
  return classified.path.length > 0 ? classified.path : null;
}

export interface ParsedLocalReference {
  path: string;
  query: string;
  hash: string;
  isDirectory: boolean;
}

export function resolveLocalReferenceParts(
  reference: string,
  fromPath: string,
): ParsedLocalReference | null {
  const classified = classifyReference(reference, fromPath);
  if (classified.kind !== 'local') return null;
  return {
    path: classified.path,
    query: classified.query,
    hash: classified.hash,
    isDirectory: classified.isDirectory,
  };
}
