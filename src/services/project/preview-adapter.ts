import type { ProjectAssetMeta, ProjectFile, ProjectWorkspace, SourceFiles } from '@/types';
import { isScriptLanguage } from '@/types';
import { resolveProjectReference } from './project-paths';
import { isLegacyThreeFileWorkspace, LEGACY_FILE_IDS, orderedProjectFiles } from './virtual-filesystem';
import { resolveCssStylesheet } from '@/services/runtime/css-resolver';
import { resolveEsModuleGraph } from '@/services/runtime/js-resolver';

export interface PreviewBundle {
  sources: SourceFiles;
  entryFileId: string | null;
  activeWebsitePageId: string | null;
  activeWebsitePagePath: string | null;
  scriptFileId: string | null;
  styleFileIds: string[];
  scriptFileIds: string[];
  /** Individual stylesheet dependencies so single-stylesheet CSS hot updates stay scoped. */
  stylesheets: Array<{
    entryFileId: string;
    path: string;
    dependencyFileIds: string[];
    css: string;
    hasAssetTokens: boolean;
  }>;
  missingReferences: string[];
  unsupportedNotices: string[];
  /** Signature of JSON files & assets to refresh data-dependent previews cleanly. */
  dataSignature: string;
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
    if (!file || !isScriptLanguage(file.language)) {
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
 * Derive project-aware preview bundle for the active website page.
 * Resolves only the active page's explicit CSS/JS dependencies (including @imports and ES modules)
 * while retaining narrow implicit injection only for legacy 3-file starter workspaces.
 */
export function derivePreviewBundle(
  workspace: ProjectWorkspace,
  assets: Record<string, ProjectAssetMeta> = {},
): PreviewBundle {
  const files = orderedProjectFiles(workspace);
  const byPath = indexFiles(workspace);
  const assetPaths = new Set(Object.values(assets).map((asset) => asset.path));

  const preferredId = workspace.activeWebsitePageId ?? workspace.entryFileId;
  const preferredFile = preferredId ? workspace.files[preferredId] : undefined;
  const entryFallback = workspace.entryFileId ? workspace.files[workspace.entryFileId] : undefined;
  const entry =
    preferredFile?.language === 'html'
      ? preferredFile
      : entryFallback?.language === 'html'
        ? entryFallback
        : files.find((file) => file.language === 'html') ?? null;

  const dataSignature = [
    ...files
      .filter((file) => file.language === 'json')
      .map((file) => `${file.id}:${file.revision}`),
    ...Object.values(assets)
      .sort((a, b) => a.path.localeCompare(b.path))
      .map((asset) => `${asset.id}:${asset.path}:${asset.revision}`),
  ].join('|');

  if (!entry) {
    return {
      sources: { html: '', css: '', js: '' },
      entryFileId: null,
      activeWebsitePageId: null,
      activeWebsitePagePath: null,
      scriptFileId: null,
      styleFileIds: [],
      scriptFileIds: [],
      stylesheets: [],
      missingReferences: [],
      unsupportedNotices: files.length > 0 ? ['No HTML entry page in workspace.'] : [],
      dataSignature,
    };
  }

  const rewritten = rewriteEntryHtml(entry.content, entry.path, byPath);
  const legacy = isLegacyThreeFileWorkspace(workspace);

  const rootStyleFiles =
    rewritten.styleFiles.length > 0
      ? rewritten.styleFiles
      : legacy && workspace.files[LEGACY_FILE_IDS.css]
        ? [workspace.files[LEGACY_FILE_IDS.css]]
        : [];

  const rootScriptFiles =
    rewritten.scriptFiles.length > 0
      ? rewritten.scriptFiles
      : legacy && workspace.files[LEGACY_FILE_IDS.js]
        ? [workspace.files[LEGACY_FILE_IDS.js]]
        : [];

  const allStyleIds = new Set<string>();
  const allMissing = new Set<string>(rewritten.missingReferences);
  const stylesheets: PreviewBundle['stylesheets'] = [];

  for (const styleFile of rootStyleFiles) {
    const resolved = resolveCssStylesheet(styleFile, byPath, assetPaths);
    for (const id of resolved.dependencyFileIds) allStyleIds.add(id);
    for (const missing of resolved.missingResources) {
      allMissing.add(missing.missingPath);
    }
    stylesheets.push({
      entryFileId: styleFile.id,
      path: styleFile.path,
      dependencyFileIds: resolved.dependencyFileIds,
      css: resolved.css,
      hasAssetTokens: resolved.hasAssetTokens,
    });
  }

  const allScriptIds = new Set<string>();
  const orderedScriptContents: string[] = [];
  for (const scriptFile of rootScriptFiles) {
    const graph = resolveEsModuleGraph(scriptFile, byPath);
    for (const id of graph.dependencyFileIds) allScriptIds.add(id);
    for (const missing of graph.missingModules) allMissing.add(missing.missingPath);
    for (const unit of graph.modules) orderedScriptContents.push(unit.code);
  }

  const unsupportedNotices: string[] = [];
  if (allMissing.size > 0) {
    const list = [...allMissing];
    unsupportedNotices.push(
      `Unresolved local reference${list.length === 1 ? '' : 's'}: ${list.slice(0, 4).join(', ')}${list.length > 4 ? '…' : ''}.`,
    );
  }

  return {
    sources: {
      html: entry.content,
      css: stylesheets.map((sheet) => sheet.css).join('\n\n'),
      js: orderedScriptContents.join('\n\n'),
    },
    entryFileId: workspace.entryFileId,
    activeWebsitePageId: entry.id,
    activeWebsitePagePath: entry.path,
    scriptFileId: rootScriptFiles[0]?.id ?? null,
    styleFileIds: [...allStyleIds],
    scriptFileIds: [...allScriptIds],
    stylesheets,
    missingReferences: [...allMissing],
    unsupportedNotices,
    dataSignature,
  };
}

export function derivePreviewSources(workspace: ProjectWorkspace): SourceFiles {
  return derivePreviewBundle(workspace).sources;
}
