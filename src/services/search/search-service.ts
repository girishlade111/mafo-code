import type { ProjectFile, ProjectWorkspace } from '@/types';
import { orderedProjectFiles } from '@/services/project/virtual-filesystem';

export interface SearchOptions {
  query: string;
  caseSensitive?: boolean;
  useRegex?: boolean;
  wholeWord?: boolean;
  fileFilter?: string;
  maxResults?: number;
}

export interface SearchMatch {
  fileId: string;
  path: string;
  line: number;
  column: number;
  lineText: string;
  matchStart: number;
  matchEnd: number;
}

export interface SearchFileResult {
  fileId: string;
  path: string;
  matches: SearchMatch[];
}

export interface SearchResult {
  matches: SearchMatch[];
  files: SearchFileResult[];
  totalMatches: number;
  truncated: boolean;
  error?: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Build the matcher for a query. Returns null when the query is empty or the regex is invalid.
 */
export function buildSearchMatcher(options: SearchOptions): {
  regex: RegExp | null;
  error?: string;
} {
  const query = options.query;
  if (!query) return { regex: null };

  let pattern = options.useRegex ? query : escapeRegExp(query);
  if (options.wholeWord) pattern = `\\b(?:${pattern})\\b`;

  try {
    return {
      regex: new RegExp(pattern, options.caseSensitive ? 'g' : 'gi'),
    };
  } catch {
    return {
      regex: null,
      error: 'Invalid regular expression.',
    };
  }
}

/**
 * Search every file in the workspace for a query. Pure and deterministic.
 */
export function searchWorkspace(
  workspace: ProjectWorkspace,
  options: SearchOptions,
): SearchResult {
  const maxResults = options.maxResults ?? 500;
  const empty: SearchResult = {
    matches: [],
    files: [],
    totalMatches: 0,
    truncated: false,
  };
  if (!options.query) return empty;

  const { regex, error } = buildSearchMatcher(options);
  if (!regex) {
    return { ...empty, error: error ?? 'Nothing to search for.' };
  }

  const fileFilter = (options.fileFilter ?? '').trim().toLowerCase();
  const files = orderedProjectFiles(workspace).filter((file) =>
    fileFilter ? file.path.toLowerCase().includes(fileFilter) : true,
  );

  const matches: SearchMatch[] = [];
  const byFile: SearchFileResult[] = [];
  let truncated = false;

  for (const file of files) {
    const fileMatches = searchFile(file, regex, maxResults - matches.length);
    if (fileMatches.truncated) truncated = true;
    if (fileMatches.matches.length === 0) continue;
    matches.push(...fileMatches.matches);
    byFile.push({
      fileId: file.id,
      path: file.path,
      matches: fileMatches.matches,
    });
    if (matches.length >= maxResults) {
      truncated = true;
      break;
    }
  }

  return {
    matches,
    files: byFile,
    totalMatches: matches.length,
    truncated,
  };
}

function searchFile(
  file: ProjectFile,
  regex: RegExp,
  remaining: number,
): { matches: SearchMatch[]; truncated: boolean } {
  const matches: SearchMatch[] = [];
  if (remaining <= 0) return { matches, truncated: true };

  const lines = file.content.split('\n');
  let truncated = false;

  for (let index = 0; index < lines.length; index += 1) {
    const lineText = lines[index] ?? '';
    regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(lineText)) !== null) {
      if (match[0].length === 0) {
        regex.lastIndex += 1;
        continue;
      }
      matches.push({
        fileId: file.id,
        path: file.path,
        line: index + 1,
        column: match.index + 1,
        lineText,
        matchStart: match.index,
        matchEnd: match.index + match[0].length,
      });
      if (matches.length >= remaining) {
        truncated = true;
        return { matches, truncated };
      }
    }
  }

  return { matches, truncated };
}
