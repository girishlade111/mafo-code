import type { ProjectFile, ProjectWorkspace, SourceFiles } from '@/types';
import { resolveProjectReference } from './project-paths';
import { isLegacyThreeFileWorkspace, LEGACY_FILE_IDS, orderedProjectFiles } from './virtual-filesystem';

export interface PreviewBundle {
  sources: SourceFiles;
  entryFileId: string | null;
  activeWebsitePageId: string | null;
  scriptFileId: string | null;
  styleFileIds: string[];
  scriptFileIds: string[];
  missingReferences: string[];
  unsupportedNotices: string[];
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
): {
  html: string;
  styleFiles: ProjectFile[];
  scriptFiles: ProjectFile[];
  missingReferences: string[];
} {
  const styleFiles: ProjectFile[] = [];
  const scriptFiles: ProjectFile[] = [];
  const seenStyles = new Set<string>();
  const seenScripts = new Set<string>();
  const missingReferences = new Set<string>();

  const rewritten = html.replace(/<link\b[^>]*>/gi, (tag) => {
    if (!/\brel\s*=\s*(?:"[^"]*\bstylesheet\b[^"]*"|'[^']*\bstylesheet\b[^']*')/i.test(tag)) {
      return tag;
    }
    const href = attribute(tag, 'href');
    if (!href || isExternal(href)) return tag;
    const resolved = resolveProjectReference(href, entryPath);
    const file = resolved ? byPath.get(resolved) : null;
    if (!file || file.language !== 'css') {
      if (resolved) missingReferences.add(resolved);
      return tag;
    }
    if (!seenStyles.has(file.id)) {
      seenStyles.add(file.id);
      styleFiles.push(file);
    }
    return `<link rel="stylesheet" href="${CANONICAL_STYLE}">`;
  });

  const withScripts = rewritten.replace(/<script\b([^>]*)>/gi, (tag) => {
    const src = attribute(tag, 'src');
    if (!src || isExternal(src)) return tag;
    const resolved = resolveProjectReference(src, entryPath);
    const file = resolved ? byPath.get(resolved) : null;
    if (!file || file.language !== 'javascript') {
      if (resolved) missingReferences.add(resolved);
      return tag;
    }
    if (!seenScripts.has(file.id)) {
      seenScripts.add(file.id);
      scriptFiles.push(file);
    }
    const type = scriptType(tag);
    return type
      ? `<script type="${type.replace(/"/g, '')}" src="${CANONICAL_SCRIPT}">`
      : `<script src="${CANONICAL_SCRIPT}">`;
  });

  return {
    html: withScripts,
    styleFiles,
    scriptFiles,
    missingReferences: [...missingReferences],
  };
}

/**
 * Derive single-page preview inputs from the multi-file workspace.
 *
 * Explicit local stylesheet and script links in the active entry HTML page are
 * resolved via the virtual filesystem. Migrated legacy three-file workspaces
 * retain their implicit style.css/script.js fallback when tags are omitted.
 * Unreferenced CSS/JS files in non-legacy multi-file projects are not blindly
 * injected into the preview document.
 */
export function derivePreviewBundle(workspace: ProjectWorkspace): PreviewBundle {
  const files = orderedProjectFiles(workspace);
  const byPath = indexFiles(workspace);

  const preferredId = workspace.activeWebsitePageId ?? workspace.entryFileId;
  const preferredFile = preferredId ? workspace.files[preferredId] : undefined;
  const entryFallback = workspace.entryFileId ? workspace.files[workspace.entryFileId] : undefined;
  const entry =
    preferredFile?.language === 'html'
      ? preferredFile
      : entryFallback?.language === 'html'
        ? entryFallback
        : files.find((file) => file.language === 'html') ?? null;

  if (!entry) {
    return {
      sources: { html: '', css: '', js: '' },
      entryFileId: null,
      activeWebsitePageId: null,
      scriptFileId: null,
      styleFileIds: [],
      scriptFileIds: [],
      missingReferences: [],
      unsupportedNotices: files.length > 0 ? ['No HTML entry page in workspace.'] : [],
    };
  }

  const rewritten = rewriteEntryHtml(entry.content, entry.path, byPath);
  const legacy = isLegacyThreeFileWorkspace(workspace);

  const styleFiles =
    rewritten.styleFiles.length > 0
      ? rewritten.styleFiles
      : legacy && workspace.files[LEGACY_FILE_IDS.css]
        ? [workspace.files[LEGACY_FILE_IDS.css]]
        : [];

  const scriptFiles =
    rewritten.scriptFiles.length > 0
      ? rewritten.scriptFiles
      : legacy && workspace.files[LEGACY_FILE_IDS.js]
        ? [workspace.files[LEGACY_FILE_IDS.js]]
        : [];

  const unsupportedNotices: string[] = [];
  const htmlCount = files.filter((file) => file.language === 'html').length;
  if (htmlCount > 1) {
    unsupportedNotices.push(
      `Previewing ${entry.path} (multi-page navigation runs in a later phase).`,
    );
  }
  if (rewritten.missingReferences.length > 0) {
    unsupportedNotices.push(
      `Unresolved local reference${rewritten.missingReferences.length === 1 ? '' : 's'}: ${rewritten.missingReferences.join(', ')}.`,
    );
  }

  return {
    sources: {
      html: rewritten.html,
      css: styleFiles.map((file) => file.content).join('\n\n'),
      js: scriptFiles.map((file) => file.content).join('\n\n'),
    },
    entryFileId: workspace.entryFileId,
    activeWebsitePageId: entry.id,
    scriptFileId: scriptFiles[0]?.id ?? null,
    styleFileIds: styleFiles.map((file) => file.id),
    scriptFileIds: scriptFiles.map((file) => file.id),
    missingReferences: rewritten.missingReferences,
    unsupportedNotices,
  };
}

export function derivePreviewSources(workspace: ProjectWorkspace): SourceFiles {
  return derivePreviewBundle(workspace).sources;
}
