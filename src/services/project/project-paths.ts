import type { ProjectLanguage } from '@/types';

export const SUPPORTED_EXTENSIONS = [
  '.html',
  '.htm',
  '.css',
  '.js',
  '.mjs',
  '.json',
  '.md',
  '.markdown',
] as const;

const LANGUAGE_BY_EXTENSION: Record<string, ProjectLanguage> = {
  '.html': 'html',
  '.htm': 'html',
  '.css': 'css',
  '.js': 'javascript',
  '.mjs': 'javascript',
  '.json': 'json',
  '.md': 'markdown',
  '.markdown': 'markdown',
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

export function isSupportedProjectPath(path: string): boolean {
  return classifyProjectLanguage(path) !== null;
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

/**
 * Resolve a reference from an HTML file to a project-relative path.
 * Returns null for external, empty, or escaping references.
 */
export function resolveProjectReference(reference: string, fromPath: string): string | null {
  const trimmed = reference.trim();
  if (!trimmed) return null;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(trimmed)) return null;
  const withoutQuery = trimmed.split(/[?#]/, 1)[0] ?? '';
  if (!withoutQuery) return null;
  let decoded: string;
  try {
    decoded = decodeURI(withoutQuery);
  } catch {
    decoded = withoutQuery;
  }
  const stack = decoded.startsWith('/') ? [] : projectDirname(fromPath).split('/').filter(Boolean);
  for (const segment of decoded.split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') {
      if (stack.length === 0) return null;
      stack.pop();
    } else {
      stack.push(segment);
    }
  }
  return stack.length > 0 ? stack.join('/') : null;
}
