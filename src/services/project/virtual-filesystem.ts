import { DEFAULT_CSS, DEFAULT_HTML, DEFAULT_JS } from '@/constants/files';
import type { ProjectFile, ProjectLanguage, ProjectWorkspace } from '@/types';
import { createId } from '@/utils/id';
import {
  classifyProjectLanguage,
  isSupportedProjectPath,
  normalizeProjectPath,
  projectBasename,
  projectExtension,
  ProjectPathError,
  suggestUniqueProjectPath,
} from './project-paths';

export const LEGACY_FILE_IDS = {
  html: 'html',
  css: 'css',
  js: 'js',
} as const;

export const STARTER_PATHS = {
  html: 'index.html',
  css: 'style.css',
  js: 'script.js',
} as const;

export function createProjectFile(
  path: string,
  content: string,
  language?: ProjectLanguage,
  updatedAt = Date.now(),
): ProjectFile {
  const normalized = normalizeProjectPath(path);
  const resolvedLanguage = language ?? classifyProjectLanguage(normalized);
  if (!resolvedLanguage) {
    throw new ProjectPathError(`Unsupported file extension: ${projectExtension(normalized) || 'none'}.`);
  }
  return {
    id: createId('file'),
    path: normalized,
    content,
    language: resolvedLanguage,
    updatedAt,
  };
}

export function createDefaultWorkspace(now = Date.now()): ProjectWorkspace {
  const files: Record<string, ProjectFile> = {
    [LEGACY_FILE_IDS.html]: {
      id: LEGACY_FILE_IDS.html,
      path: STARTER_PATHS.html,
      content: DEFAULT_HTML,
      language: 'html',
      updatedAt: now,
    },
    [LEGACY_FILE_IDS.css]: {
      id: LEGACY_FILE_IDS.css,
      path: STARTER_PATHS.css,
      content: DEFAULT_CSS,
      language: 'css',
      updatedAt: now,
    },
    [LEGACY_FILE_IDS.js]: {
      id: LEGACY_FILE_IDS.js,
      path: STARTER_PATHS.js,
      content: DEFAULT_JS,
      language: 'javascript',
      updatedAt: now,
    },
  };
  return {
    files,
    fileOrder: [LEGACY_FILE_IDS.html, LEGACY_FILE_IDS.css, LEGACY_FILE_IDS.js],
    activeFileId: LEGACY_FILE_IDS.html,
    entryFileId: LEGACY_FILE_IDS.html,
  };
}

export function workspaceFromLegacy(
  html: string,
  css: string,
  js: string,
  updatedAt = Date.now(),
): ProjectWorkspace {
  const workspace = createDefaultWorkspace(updatedAt);
  workspace.files[LEGACY_FILE_IDS.html] = {
    ...workspace.files[LEGACY_FILE_IDS.html],
    content: html,
  };
  workspace.files[LEGACY_FILE_IDS.css] = {
    ...workspace.files[LEGACY_FILE_IDS.css],
    content: css,
  };
  workspace.files[LEGACY_FILE_IDS.js] = {
    ...workspace.files[LEGACY_FILE_IDS.js],
    content: js,
  };
  return workspace;
}

export function cloneWorkspace(workspace: ProjectWorkspace): ProjectWorkspace {
  const files: Record<string, ProjectFile> = {};
  for (const id of workspace.fileOrder) {
    const file = workspace.files[id];
    if (file) files[id] = { ...file };
  }
  return {
    files,
    fileOrder: [...workspace.fileOrder],
    activeFileId: workspace.activeFileId,
    entryFileId: workspace.entryFileId,
  };
}

export function orderedProjectFiles(workspace: ProjectWorkspace): ProjectFile[] {
  const seen = new Set<string>();
  const result: ProjectFile[] = [];
  for (const id of workspace.fileOrder) {
    const file = workspace.files[id];
    if (!file || seen.has(id)) continue;
    seen.add(id);
    result.push(file);
  }
  for (const file of Object.values(workspace.files)) {
    if (!seen.has(file.id)) result.push(file);
  }
  return result;
}

export function findFileByPath(
  workspace: ProjectWorkspace,
  path: string,
): ProjectFile | null {
  const normalized = path.replace(/\\/g, '/');
  for (const file of Object.values(workspace.files)) {
    if (file.path === normalized) return file;
  }
  return null;
}

export function pathExists(workspace: ProjectWorkspace, path: string): boolean {
  return findFileByPath(workspace, path) !== null;
}

export function uniqueProjectPath(workspace: ProjectWorkspace, path: string): string {
  return suggestUniqueProjectPath(path, (candidate) => pathExists(workspace, candidate));
}

export function isEntryLanguage(language: ProjectLanguage): boolean {
  return language === 'html';
}

export function firstHtmlFile(workspace: ProjectWorkspace): ProjectFile | null {
  return orderedProjectFiles(workspace).find((file) => file.language === 'html') ?? null;
}

/**
 * Ensure the workspace points at a valid active file and HTML entry.
 * Returns a new workspace object when a repair is needed.
 */
export function repairWorkspace(workspace: ProjectWorkspace): ProjectWorkspace {
  const files = orderedProjectFiles(workspace);
  if (files.length === 0) return createDefaultWorkspace();
  const ids = new Set(files.map((file) => file.id));
  const fileOrder = files.map((file) => file.id);
  const activeFileId = ids.has(workspace.activeFileId)
    ? workspace.activeFileId
    : fileOrder[0];
  const entry = workspace.files[workspace.entryFileId];
  const entryFileId =
    entry && entry.language === 'html'
      ? entry.id
      : files.find((file) => file.language === 'html')?.id ?? '';

  if (
    fileOrder.length === workspace.fileOrder.length &&
    fileOrder.every((id, index) => workspace.fileOrder[index] === id) &&
    activeFileId === workspace.activeFileId &&
    entryFileId === workspace.entryFileId
  ) {
    return workspace;
  }
  return { files: { ...workspace.files }, fileOrder, activeFileId, entryFileId };
}

export function isSupportedPath(path: string): boolean {
  try {
    return isSupportedProjectPath(normalizeProjectPath(path));
  } catch {
    return false;
  }
}

export function basenameOf(path: string): string {
  return projectBasename(path);
}
