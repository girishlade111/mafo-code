import type { ProjectFile, ProjectWorkspace, SourceFiles } from '@/types';
import { resolveProjectReference } from './project-paths';
import { orderedProjectFiles } from './virtual-filesystem';

export interface PreviewBundle {
  sources: SourceFiles;
  entryFileId: string | null;
  scriptFileId: string | null;
  styleFileIds: string[];
  scriptFileIds: string[];
}

const CANONICAL_STYLE = 'style.css';
const CANONICAL_SCRIPT = 'script.js';

function indexFiles(workspace: ProjectWorkspace): Map<string, ProjectFile> {
  const byPath = new Map<string, ProjectFile>();
  for (const file of Object.values(workspace.files)) {
    byPath.set(file.path, file);
  }
  return byPath;
}

function isExternal(value: string): boolean {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value.trim());
}

function attribute(tag: string, name: string): string | null {
  const match = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag);
  return match ? match[1] ?? match[2] ?? null : null;
}

function scriptType(tag: string): string | null {
  return attribute(tag, 'type');
}

function rewriteEntryHtml(
  html: string,
  entryPath: string,
  byPath: Map<string, ProjectFile>,
): { html: string; styleFiles: ProjectFile[]; scriptFiles: ProjectFile[] } {
  const styleFiles: ProjectFile[] = [];
  const scriptFiles: ProjectFile[] = [];
  const seenStyles = new Set<string>();
  const seenScripts = new Set<string>();

  const rewritten = html.replace(/<link\b[^>]*>/gi, (tag) => {
    if (!/\brel\s*=\s*(?:"[^"]*\bstylesheet\b[^"]*"|'[^']*\bstylesheet\b[^']*')/i.test(tag)) {
      return tag;
    }
    const href = attribute(tag, 'href');
    if (!href || isExternal(href)) return tag;
    const resolved = resolveProjectReference(href, entryPath);
    const file = resolved ? byPath.get(resolved) : null;
    if (!file || file.language !== 'css') return tag;
    if (!seenStyles.has(file.id)) {
      seenStyles.add(file.id);
      styleFiles.push(file);
    }
    return `<link rel="stylesheet" href="${CANONICAL_STYLE}">`;
  });

  const withScripts = rewritten.replace(/<script\b([^>]*)>/gi, (tag, attributes: string) => {
    const src = attribute(tag, 'src');
    if (!src || isExternal(src)) return tag;
    const resolved = resolveProjectReference(src, entryPath);
    const file = resolved ? byPath.get(resolved) : null;
    if (!file || file.language !== 'javascript') return tag;
    if (!seenScripts.has(file.id)) {
      seenScripts.add(file.id);
      scriptFiles.push(file);
    }
    const type = scriptType(tag);
    return type
      ? `<script type="${type.replace(/"/g, '')}" src="${CANONICAL_SCRIPT}">`
      : `<script src="${CANONICAL_SCRIPT}">`;
  });

  return { html: withScripts, styleFiles, scriptFiles };
}

function collectFallback(
  files: ProjectFile[],
  language: ProjectFile['language'],
  entryId: string | null,
): ProjectFile[] {
  return files.filter((file) => file.language === language && file.id !== entryId);
}

/**
 * Derive the single-page preview inputs from the multi-file workspace.
 *
 * The adapter keeps the sandbox runtime single-page: local HTML references are
 * rewritten to the canonical preview names and every referenced CSS/JS file is
 * concatenated in project order. When the entry page has no local references,
 * all stylesheets and scripts are included so an unlinked file still previews.
 */
export function derivePreviewBundle(workspace: ProjectWorkspace): PreviewBundle {
  const files = orderedProjectFiles(workspace);
  const byPath = indexFiles(workspace);
  const entry =
    workspace.files[workspace.entryFileId]?.language === 'html'
      ? workspace.files[workspace.entryFileId]
      : files.find((file) => file.language === 'html') ?? null;

  if (!entry) {
    return {
      sources: { html: '', css: '', js: '' },
      entryFileId: null,
      scriptFileId: null,
      styleFileIds: [],
      scriptFileIds: [],
    };
  }

  const rewritten = rewriteEntryHtml(entry.content, entry.path, byPath);
  const styleFiles =
    rewritten.styleFiles.length > 0
      ? rewritten.styleFiles
      : collectFallback(files, 'css', entry.id);
  const scriptFiles =
    rewritten.scriptFiles.length > 0
      ? rewritten.scriptFiles
      : collectFallback(files, 'javascript', entry.id);

  return {
    sources: {
      html: rewritten.html,
      css: styleFiles.map((file) => file.content).join('\n\n'),
      js: scriptFiles.map((file) => file.content).join('\n\n'),
    },
    entryFileId: entry.id,
    scriptFileId: scriptFiles[0]?.id ?? null,
    styleFileIds: styleFiles.map((file) => file.id),
    scriptFileIds: scriptFiles.map((file) => file.id),
  };
}

export function derivePreviewSources(workspace: ProjectWorkspace): SourceFiles {
  return derivePreviewBundle(workspace).sources;
}
