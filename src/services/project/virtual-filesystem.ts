import { DEFAULT_CSS, DEFAULT_HTML, DEFAULT_JS } from '@/constants/files';
import type { ProjectFile, ProjectLanguage, ProjectWorkspace } from '@/types';
import { createId } from '@/utils/id';
import {
  classifyProjectLanguage,
  isSupportedProjectPath,
  normalizeProjectPath,
  projectBasename,
  projectDirname,
  projectExtension,
  ProjectPathError,
  suggestUniqueProjectPath,
} from './project-paths';

export const WORKSPACE_RECORD_ID = 'default';
export const CURRENT_SCHEMA_VERSION = 2;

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
  now = Date.now(),
): ProjectFile {
  const normalized = normalizeProjectPath(path);
  const resolvedLanguage = language ?? classifyProjectLanguage(normalized);
  if (!resolvedLanguage) {
    throw new ProjectPathError(`Unsupported file extension: ${projectExtension(normalized) || 'none'}.`);
  }
  return {
    id: createId('file'),
    name: projectBasename(normalized),
    path: normalized,
    language: resolvedLanguage,
    content,
    revision: 1,
    createdAt: now,
    updatedAt: now,
  };
}

export function createDefaultWorkspace(now = Date.now()): ProjectWorkspace {
  const files: Record<string, ProjectFile> = {
    [LEGACY_FILE_IDS.html]: {
      id: LEGACY_FILE_IDS.html,
      name: STARTER_PATHS.html,
      path: STARTER_PATHS.html,
      language: 'html',
      content: DEFAULT_HTML,
      revision: 1,
      createdAt: now,
      updatedAt: now,
    },
    [LEGACY_FILE_IDS.css]: {
      id: LEGACY_FILE_IDS.css,
      name: STARTER_PATHS.css,
      path: STARTER_PATHS.css,
      language: 'css',
      content: DEFAULT_CSS,
      revision: 1,
      createdAt: now,
      updatedAt: now,
    },
    [LEGACY_FILE_IDS.js]: {
      id: LEGACY_FILE_IDS.js,
      name: STARTER_PATHS.js,
      path: STARTER_PATHS.js,
      language: 'javascript',
      content: DEFAULT_JS,
      revision: 1,
      createdAt: now,
      updatedAt: now,
    },
  };
  return {
    id: WORKSPACE_RECORD_ID,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    files,
    fileOrder: [LEGACY_FILE_IDS.html, LEGACY_FILE_IDS.css, LEGACY_FILE_IDS.js],
    activeFileId: LEGACY_FILE_IDS.html,
    entryFileId: LEGACY_FILE_IDS.html,
    activeWebsitePageId: LEGACY_FILE_IDS.html,
    updatedAt: now,
  };
}

export function createEmptyWorkspace(now = Date.now()): ProjectWorkspace {
  return {
    id: WORKSPACE_RECORD_ID,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    files: {},
    fileOrder: [],
    activeFileId: null,
    entryFileId: null,
    activeWebsitePageId: null,
    updatedAt: now,
  };
}

export function workspaceFromLegacy(
  html: string,
  css: string,
  js: string,
  updatedAt = Date.now(),
  preferredActiveFile?: string | null,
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
  if (preferredActiveFile && workspace.files[preferredActiveFile]) {
    workspace.activeFileId = preferredActiveFile;
  }
  return workspace;
}

export function cloneWorkspace(workspace: ProjectWorkspace): ProjectWorkspace {
  const files: Record<string, ProjectFile> = {};
  for (const id of workspace.fileOrder) {
    const file = workspace.files[id];
    if (file) files[id] = { ...file };
  }
  for (const file of Object.values(workspace.files)) {
    if (!files[file.id]) files[file.id] = { ...file };
  }
  return {
    id: workspace.id || WORKSPACE_RECORD_ID,
    schemaVersion: workspace.schemaVersion || CURRENT_SCHEMA_VERSION,
    files,
    fileOrder: [...workspace.fileOrder],
    activeFileId: workspace.activeFileId,
    entryFileId: workspace.entryFileId,
    activeWebsitePageId: workspace.activeWebsitePageId,
    updatedAt: workspace.updatedAt,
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

export function findFileById(workspace: ProjectWorkspace, fileId: string | null | undefined): ProjectFile | null {
  if (!fileId) return null;
  return workspace.files[fileId] ?? null;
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

export function chooseEntryFileId(files: ProjectFile[]): string | null {
  const htmlFiles = files.filter((file) => file.language === 'html');
  if (htmlFiles.length === 0) return null;
  const rootHtml = htmlFiles.find((file) => file.path.toLowerCase() === 'index.html');
  if (rootHtml) return rootHtml.id;
  const rootHtm = htmlFiles.find((file) => file.path.toLowerCase() === 'index.htm');
  if (rootHtm) return rootHtm.id;
  return htmlFiles[0].id;
}

export function firstHtmlFile(workspace: ProjectWorkspace): ProjectFile | null {
  return orderedProjectFiles(workspace).find((file) => file.language === 'html') ?? null;
}

export function listProjectDirectories(workspace: ProjectWorkspace): string[] {
  const directories = new Set<string>();
  for (const file of orderedProjectFiles(workspace)) {
    let dir = projectDirname(file.path);
    while (dir) {
      directories.add(dir);
      dir = projectDirname(dir);
    }
  }
  return [...directories].sort((a, b) => a.localeCompare(b));
}

export function isLegacyThreeFileWorkspace(workspace: ProjectWorkspace): boolean {
  const files = orderedProjectFiles(workspace);
  return (
    files.length === 3 &&
    Boolean(workspace.files[LEGACY_FILE_IDS.html]) &&
    Boolean(workspace.files[LEGACY_FILE_IDS.css]) &&
    Boolean(workspace.files[LEGACY_FILE_IDS.js])
  );
}

/**
 * Ensure the workspace points at valid active/entry/website file IDs without
 * recreating starter files when the workspace is intentionally empty.
 */
export function repairWorkspace(
  workspace: Pick<ProjectWorkspace, 'files' | 'fileOrder' | 'activeFileId' | 'entryFileId'> &
    Partial<Pick<ProjectWorkspace, 'id' | 'schemaVersion' | 'activeWebsitePageId' | 'updatedAt'>>,
): ProjectWorkspace {
  const files = orderedProjectFiles({
    id: workspace.id || WORKSPACE_RECORD_ID,
    schemaVersion: workspace.schemaVersion || CURRENT_SCHEMA_VERSION,
    files: workspace.files,
    fileOrder: workspace.fileOrder,
    activeFileId: workspace.activeFileId,
    entryFileId: workspace.entryFileId,
    activeWebsitePageId: workspace.activeWebsitePageId ?? null,
    updatedAt: workspace.updatedAt ?? Date.now(),
  });

  if (files.length === 0) {
    return {
      id: workspace.id || WORKSPACE_RECORD_ID,
      schemaVersion: workspace.schemaVersion || CURRENT_SCHEMA_VERSION,
      files: {},
      fileOrder: [],
      activeFileId: null,
      entryFileId: null,
      activeWebsitePageId: null,
      updatedAt: workspace.updatedAt ?? Date.now(),
    };
  }

  const ids = new Set(files.map((file) => file.id));
  const fileOrder = files.map((file) => file.id);
  const activeFileId =
    workspace.activeFileId && ids.has(workspace.activeFileId)
      ? workspace.activeFileId
      : fileOrder[0];

  const entry = workspace.entryFileId ? workspace.files[workspace.entryFileId] : undefined;
  const entryFileId =
    entry && entry.language === 'html' && ids.has(entry.id)
      ? entry.id
      : chooseEntryFileId(files);

  const activeWebsite = workspace.activeWebsitePageId
    ? workspace.files[workspace.activeWebsitePageId]
    : undefined;
  const activeWebsitePageId =
    activeWebsite && activeWebsite.language === 'html' && ids.has(activeWebsite.id)
      ? activeWebsite.id
      : entryFileId;

  const id = workspace.id || WORKSPACE_RECORD_ID;
  const schemaVersion = workspace.schemaVersion || CURRENT_SCHEMA_VERSION;
  const updatedAt = workspace.updatedAt ?? Date.now();

  if (
    id === workspace.id &&
    schemaVersion === workspace.schemaVersion &&
    fileOrder.length === workspace.fileOrder.length &&
    fileOrder.every((item, index) => workspace.fileOrder[index] === item) &&
    activeFileId === workspace.activeFileId &&
    entryFileId === workspace.entryFileId &&
    activeWebsitePageId === workspace.activeWebsitePageId
  ) {
    return workspace as ProjectWorkspace;
  }

  return {
    id,
    schemaVersion,
    files: { ...workspace.files },
    fileOrder,
    activeFileId,
    entryFileId,
    activeWebsitePageId,
    updatedAt,
  };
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
