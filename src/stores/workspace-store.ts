import { create } from 'zustand';
import type {
  ImportApplyOptions,
  ImportApplyResult,
  ImportCandidate,
  ProjectFile,
  ProjectWorkspace,
  SaveStatus,
  SourceFiles,
} from '@/types';
import {
  classifyProjectLanguage,
  normalizeProjectPath,
  projectBasename,
  projectExtension,
  ProjectPathError,
} from '@/services/project/project-paths';
import { LANGUAGE_LABEL } from '@/services/project/project-types';
import {
  chooseEntryFileId,
  cloneWorkspace,
  createDefaultWorkspace,
  createProjectFile,
  findFileById,
  findFileByPath,
  orderedProjectFiles,
  pathExists,
  repairWorkspace,
  uniqueProjectPath,
} from '@/services/project/virtual-filesystem';
import { derivePreviewBundle, type PreviewBundle } from '@/services/project/preview-adapter';
import {
  describeStorageError,
  loadWorkspace,
  saveWorkspace,
} from '@/services/storage/workspace-repository';

interface WorkspaceState {
  workspace: ProjectWorkspace;
  /** Derived single-page preview bundle. Never mutate directly. */
  previewBundle: PreviewBundle;
  /** Derived single-page preview inputs. Never mutate directly. */
  sources: SourceFiles;
  hydrated: boolean;
  persistenceEnabled: boolean;
  saveStatus: SaveStatus;
  saveError: string | null;
  lastSavedAt: number | null;
  hydrate: () => Promise<void>;
  getFileById: (fileId: string) => ProjectFile | null;
  getFileByPath: (path: string) => ProjectFile | null;
  setFileContent: (fileId: string, value: string) => void;
  updateFileContent: (fileId: string, value: string) => void;
  createFile: (path: string, content?: string) => ProjectFile;
  renameFile: (fileId: string, path: string) => ProjectFile;
  duplicateFile: (fileId: string, targetPath?: string) => ProjectFile | null;
  deleteFile: (fileId: string) => boolean;
  selectFile: (fileId: string) => void;
  setActiveFile: (fileId: string) => void;
  setEntryFile: (fileId: string) => boolean;
  setActiveWebsitePage: (fileId: string | null) => boolean;
  mergeProject: (
    files: ImportCandidate[],
    options?: Omit<ImportApplyOptions, 'mode'>,
  ) => ImportApplyResult;
  replaceProject: (
    files: ImportCandidate[],
    options?: Omit<ImportApplyOptions, 'mode'>,
  ) => ImportApplyResult;
  applyImport: (files: ImportCandidate[], options: ImportApplyOptions) => ImportApplyResult;
  setWorkspace: (workspace: ProjectWorkspace) => void;
  resetWorkspace: () => Promise<void>;
  saveNow: (options?: { explicit?: boolean }) => Promise<boolean>;
}

let hydrationPromise: Promise<void> | null = null;

const initialWorkspace = createDefaultWorkspace();

function present(
  workspace: ProjectWorkspace,
): Pick<WorkspaceState, 'workspace' | 'previewBundle' | 'sources'> {
  const previewBundle = derivePreviewBundle(workspace);
  return {
    workspace,
    previewBundle,
    sources: previewBundle.sources,
  };
}

function withContent(workspace: ProjectWorkspace, fileId: string, content: string): ProjectWorkspace {
  const file = workspace.files[fileId];
  if (!file || file.content === content) return workspace;
  const now = Date.now();
  return {
    ...workspace,
    updatedAt: now,
    files: {
      ...workspace.files,
      [fileId]: {
        ...file,
        content,
        revision: (file.revision || 1) + 1,
        updatedAt: now,
      },
    },
  };
}

export const useWorkspaceStore = create<WorkspaceState>()((set, get) => ({
  ...present(initialWorkspace),
  hydrated: false,
  persistenceEnabled: false,
  saveStatus: 'loading',
  saveError: null,
  lastSavedAt: null,

  hydrate: () => {
    if (hydrationPromise) return hydrationPromise;
    hydrationPromise = (async () => {
      const result = await loadWorkspace();
      if (result.status === 'found') {
        set({
          ...present(repairWorkspace(result.workspace)),
          hydrated: true,
          persistenceEnabled: true,
          saveStatus: 'saved',
          lastSavedAt: result.updatedAt,
          saveError: null,
        });
        return;
      }
      if (result.status === 'empty') {
        const workspace = createDefaultWorkspace();
        set({
          ...present(workspace),
          hydrated: true,
          persistenceEnabled: true,
          saveStatus: 'idle',
          saveError: null,
        });
        await get().saveNow();
        return;
      }
      set({
        ...present(createDefaultWorkspace()),
        hydrated: true,
        persistenceEnabled: false,
        saveStatus: result.status === 'invalid' ? 'error' : 'unavailable',
        saveError:
          result.status === 'invalid'
            ? `${result.message} Existing local code was left untouched. Export a backup before saving.`
            : result.message,
      });
    })();
    return hydrationPromise;
  },

  getFileById: (fileId) => findFileById(get().workspace, fileId),

  getFileByPath: (path) => {
    try {
      return findFileByPath(get().workspace, normalizeProjectPath(path));
    } catch {
      return null;
    }
  },

  setFileContent: (fileId, value) => {
    const state = get();
    const next = withContent(state.workspace, fileId, value);
    if (next === state.workspace) return;
    set(present(next));
  },

  updateFileContent: (fileId, value) => {
    get().setFileContent(fileId, value);
  },

  createFile: (path, content = '') => {
    const state = get();
    const normalized = normalizeProjectPath(path);
    const language = classifyProjectLanguage(normalized);
    if (!language) {
      throw new ProjectPathError(
        `Unsupported file extension: ${projectExtension(normalized) || 'none'}.`,
      );
    }
    if (pathExists(state.workspace, normalized)) {
      throw new ProjectPathError('A file with that path already exists.');
    }
    const now = Date.now();
    const file = createProjectFile(normalized, content, language, now);
    const fileOrder = [...state.workspace.fileOrder, file.id];
    const currentEntry = state.workspace.entryFileId
      ? state.workspace.files[state.workspace.entryFileId]
      : undefined;
    const entryFileId =
      currentEntry?.language === 'html'
        ? currentEntry.id
        : file.language === 'html'
          ? file.id
          : null;
    const currentWebsite = state.workspace.activeWebsitePageId
      ? state.workspace.files[state.workspace.activeWebsitePageId]
      : undefined;
    const activeWebsitePageId =
      currentWebsite?.language === 'html' ? currentWebsite.id : entryFileId;

    const workspace: ProjectWorkspace = {
      ...state.workspace,
      files: { ...state.workspace.files, [file.id]: file },
      fileOrder,
      activeFileId: file.id,
      entryFileId,
      activeWebsitePageId,
      updatedAt: now,
    };
    set(present(workspace));
    return file;
  },

  renameFile: (fileId, path) => {
    const state = get();
    const file = state.workspace.files[fileId];
    if (!file) throw new ProjectPathError('That file no longer exists.');
    const normalized = normalizeProjectPath(path);
    const language = classifyProjectLanguage(normalized);
    if (!language) {
      throw new ProjectPathError(
        `Unsupported file extension: ${projectExtension(normalized) || 'none'}.`,
      );
    }
    if (language !== file.language) {
      throw new ProjectPathError(
        `Cannot change file type from ${LANGUAGE_LABEL[file.language]} to ${LANGUAGE_LABEL[language]} during rename. Create a new file instead.`,
      );
    }
    if (normalized === file.path) return file;
    for (const other of Object.values(state.workspace.files)) {
      if (other.id !== fileId && other.path === normalized) {
        throw new ProjectPathError('A file with that path already exists.');
      }
    }
    const now = Date.now();
    const updated: ProjectFile = {
      ...file,
      name: projectBasename(normalized),
      path: normalized,
      language,
      revision: (file.revision || 1) + 1,
      updatedAt: now,
    };
    const workspace: ProjectWorkspace = {
      ...state.workspace,
      files: { ...state.workspace.files, [fileId]: updated },
      updatedAt: now,
    };
    set(present(workspace));
    return updated;
  },

  duplicateFile: (fileId, targetPath) => {
    const state = get();
    const file = state.workspace.files[fileId];
    if (!file) return null;
    let resolvedPath: string;
    let resolvedLanguage = file.language;
    if (targetPath !== undefined) {
      resolvedPath = normalizeProjectPath(targetPath);
      const nextLanguage = classifyProjectLanguage(resolvedPath);
      if (!nextLanguage) {
        throw new ProjectPathError(
          `Unsupported file extension: ${projectExtension(resolvedPath) || 'none'}.`,
        );
      }
      if (pathExists(state.workspace, resolvedPath)) {
        throw new ProjectPathError('A file with that path already exists.');
      }
      resolvedLanguage = nextLanguage;
    } else {
      resolvedPath = uniqueProjectPath(state.workspace, file.path);
    }
    const now = Date.now();
    const copy = createProjectFile(resolvedPath, file.content, resolvedLanguage, now);
    const index = state.workspace.fileOrder.indexOf(fileId);
    const fileOrder = [...state.workspace.fileOrder];
    fileOrder.splice(index === -1 ? fileOrder.length : index + 1, 0, copy.id);
    const workspace: ProjectWorkspace = {
      ...state.workspace,
      files: { ...state.workspace.files, [copy.id]: copy },
      fileOrder,
      activeFileId: copy.id,
      updatedAt: now,
    };
    set(present(workspace));
    return copy;
  },

  deleteFile: (fileId) => {
    const state = get();
    const file = state.workspace.files[fileId];
    if (!file) return false;
    const files = { ...state.workspace.files };
    delete files[fileId];
    const oldIndex = state.workspace.fileOrder.indexOf(fileId);
    const fileOrder = state.workspace.fileOrder.filter((id) => id !== fileId);

    let activeFileId = state.workspace.activeFileId;
    if (activeFileId === fileId) {
      const nextIndex = oldIndex >= 0 ? Math.min(oldIndex, fileOrder.length - 1) : 0;
      activeFileId = fileOrder[nextIndex] ?? null;
    }

    const entryFileId =
      state.workspace.entryFileId === fileId ? null : state.workspace.entryFileId;
    const activeWebsitePageId =
      state.workspace.activeWebsitePageId === fileId ? null : state.workspace.activeWebsitePageId;

    const repaired = repairWorkspace({
      ...state.workspace,
      files,
      fileOrder,
      activeFileId,
      entryFileId,
      activeWebsitePageId,
      updatedAt: Date.now(),
    });
    set(present(repaired));
    return true;
  },

  selectFile: (fileId) => {
    const state = get();
    if (!state.workspace.files[fileId] || state.workspace.activeFileId === fileId) return;
    set({
      workspace: {
        ...state.workspace,
        activeFileId: fileId,
      },
    });
  },

  setActiveFile: (fileId) => {
    get().selectFile(fileId);
  },

  setEntryFile: (fileId) => {
    const state = get();
    const file = state.workspace.files[fileId];
    if (!file || file.language !== 'html') return false;
    if (state.workspace.entryFileId === fileId && state.workspace.activeWebsitePageId === fileId) {
      return true;
    }
    const next = {
      ...state.workspace,
      entryFileId: fileId,
      activeWebsitePageId: fileId,
      updatedAt: Date.now(),
    };
    set(present(next));
    return true;
  },

  setActiveWebsitePage: (fileId) => {
    const state = get();
    if (fileId === null) {
      if (state.workspace.activeWebsitePageId === null) return true;
      set(present({ ...state.workspace, activeWebsitePageId: null }));
      return true;
    }
    const file = state.workspace.files[fileId];
    if (!file || file.language !== 'html') return false;
    if (state.workspace.activeWebsitePageId === fileId) return true;
    set(present({ ...state.workspace, activeWebsitePageId: fileId }));
    return true;
  },

  mergeProject: (candidates, options = { conflict: 'skip' }) =>
    get().applyImport(candidates, { ...options, mode: 'merge' }),

  replaceProject: (candidates, options = { conflict: 'overwrite' }) =>
    get().applyImport(candidates, { ...options, mode: 'replace' }),

  applyImport: (candidates, options) => {
    const state = get();
    let added = 0;
    let updated = 0;
    let skipped = 0;
    let renamed = 0;
    const now = Date.now();
    const files = options.mode === 'replace' ? {} : { ...state.workspace.files };
    const order = options.mode === 'replace' ? [] : [...state.workspace.fileOrder];

    const byPath = new Map<string, ProjectFile>();
    for (const file of Object.values(files)) byPath.set(file.path, file);

    for (const candidate of candidates) {
      let normalized: string;
      let language = candidate.language;
      try {
        normalized = normalizeProjectPath(candidate.path);
        language = classifyProjectLanguage(normalized) ?? language;
      } catch {
        skipped += 1;
        continue;
      }
      const existing = byPath.get(normalized);
      if (existing) {
        const decision = options.conflictDecisions?.[normalized] ?? options.conflict;
        if (decision === 'skip') {
          skipped += 1;
          continue;
        }
        if (decision === 'rename') {
          const uniquePath = uniqueProjectPath({ ...state.workspace, files, fileOrder: order }, normalized);
          const file = createProjectFile(uniquePath, candidate.content, language, now);
          files[file.id] = file;
          order.push(file.id);
          byPath.set(file.path, file);
          renamed += 1;
          added += 1;
          continue;
        }
        files[existing.id] = {
          ...existing,
          content: candidate.content,
          language,
          revision: (existing.revision || 1) + 1,
          updatedAt: now,
        };
        updated += 1;
        continue;
      }
      const file = createProjectFile(normalized, candidate.content, language, now);
      files[file.id] = file;
      order.push(file.id);
      byPath.set(file.path, file);
      added += 1;
    }

    if (byPath.size === 0 && options.mode !== 'replace') {
      return { added, updated, skipped, renamed };
    }

    const ordered = order
      .map((id) => files[id])
      .filter((file): file is ProjectFile => Boolean(file));

    const entryPath = options.entryPath ?? null;
    let entryFileId: string | null = null;
    if (entryPath) {
      for (const file of ordered) {
        if (file.path === entryPath && file.language === 'html') {
          entryFileId = file.id;
          break;
        }
      }
    }
    if (!entryFileId) {
      const current =
        options.mode === 'merge' && state.workspace.entryFileId
          ? files[state.workspace.entryFileId]
          : undefined;
      if (current && current.language === 'html' && order.includes(current.id)) {
        entryFileId = current.id;
      } else {
        entryFileId = chooseEntryFileId(ordered);
      }
    }

    const activeFileId =
      options.mode === 'merge' &&
      state.workspace.activeFileId &&
      order.includes(state.workspace.activeFileId)
        ? state.workspace.activeFileId
        : entryFileId ?? order[0] ?? null;

    const workspace = repairWorkspace({
      ...state.workspace,
      files,
      fileOrder: order,
      activeFileId,
      entryFileId,
      activeWebsitePageId: entryFileId,
      updatedAt: now,
    });
    set(present(workspace));
    return { added, updated, skipped, renamed };
  },

  setWorkspace: (workspace) => {
    set(present(repairWorkspace(cloneWorkspace(workspace))));
  },

  resetWorkspace: async () => {
    const state = get();
    set({
      ...present(createDefaultWorkspace()),
      saveStatus: state.persistenceEnabled ? 'saving' : state.saveStatus,
    });
    await get().saveNow({ explicit: true });
  },

  saveNow: async (options) => {
    const { workspace, persistenceEnabled } = get();
    if (!persistenceEnabled && !options?.explicit) {
      return false;
    }
    set({ saveStatus: 'saving', saveError: null });
    try {
      const savedAt = await saveWorkspace(workspace);
      set({ saveStatus: 'saved', lastSavedAt: savedAt, persistenceEnabled: true, saveError: null });
      return true;
    } catch (error) {
      set({
        saveStatus: 'error',
        saveError: describeStorageError(error),
      });
      return false;
    }
  },
}));

export function selectOrderedFiles(state: WorkspaceState): ProjectFile[] {
  return orderedProjectFiles(state.workspace);
}
