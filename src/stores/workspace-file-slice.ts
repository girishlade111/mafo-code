import type { StoreApi } from 'zustand';
import type { ProjectFile, ProjectWorkspace } from '@/types';
import {
  classifyProjectLanguage,
  normalizeProjectPath,
  projectBasename,
  projectExtension,
  ProjectPathError,
} from '@/services/project/project-paths';
import { LANGUAGE_LABEL } from '@/services/project/project-types';
import {
  createProjectFile,
  pathExists,
  repairWorkspace,
  uniqueProjectPath,
} from '@/services/project/virtual-filesystem';
import {
  initialNavState,
  present,
  syncActiveProjectMeta,
  withContent,
} from '@/stores/workspace-helpers';
import type { WorkspaceState } from '@/stores/workspace-store';

type SetState = StoreApi<WorkspaceState>['setState'];
type GetState = StoreApi<WorkspaceState>['getState'];

/**
 * File CRUD slice: content edits, create, rename, duplicate, delete, undo,
 * and reorder. Kept separate from the workspace store so that file stays
 * focused on project lifecycle and persistence.
 */
export function createFileOpsSlice(set: SetState, get: GetState) {
  return {
  setFileContent: (fileId: string, value: string) => {
    const state = get();
    const next = withContent(state.workspace, fileId, value);
    if (next === state.workspace) return;
    set({
      ...present(next, state.assets),
      activeProject: syncActiveProjectMeta(state.activeProject, next, state.assets),
    });
  },

  updateFileContent: (fileId: string, value: string) => {
    get().setFileContent(fileId, value);
  },

  createFile: (path: string, content = '') => {
    const state = get();
    const normalized = normalizeProjectPath(path);
    const language = classifyProjectLanguage(normalized);
    if (!language) {
      throw new ProjectPathError(
        `Unsupported file extension: ${projectExtension(normalized) || 'none'}.`,
      );
    }
    if (pathExists(state.workspace, normalized, state.assets)) {
      throw new ProjectPathError('A file or asset with that path already exists.');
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

    let navUpdate: Partial<WorkspaceState> = {};
    if (!currentWebsite && activeWebsitePageId === file.id) {
      navUpdate = initialNavState(workspace);
    }

    set({
      ...present(workspace, state.assets),
      ...navUpdate,
      previewMode: 'website',
      activeProject: syncActiveProjectMeta(state.activeProject, workspace, state.assets),
    });
    return file;
  },

  renameFile: (fileId: string, path: string) => {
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
    if (Object.values(state.assets).some((asset) => asset.path === normalized)) {
      throw new ProjectPathError('An asset with that path already exists.');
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
    const navigationHistory = state.navigationHistory.map((entry) =>
      entry.fileId === fileId ? { ...entry, path: updated.path } : entry,
    );
    set({
      ...present(workspace, state.assets),
      navigationHistory,
      previewMode:
        state.workspace.activeFileId === fileId && updated.language !== 'markdown'
          ? 'website'
          : state.previewMode,
      activeProject: syncActiveProjectMeta(state.activeProject, workspace, state.assets),
    });
    return updated;
  },

  duplicateFile: (fileId: string, targetPath?: string) => {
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
      if (pathExists(state.workspace, resolvedPath, state.assets)) {
        throw new ProjectPathError('A file or asset with that path already exists.');
      }
      resolvedLanguage = nextLanguage;
    } else {
      resolvedPath = uniqueProjectPath(state.workspace, file.path, state.assets);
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
    set({
      ...present(workspace, state.assets),
      previewMode: 'website',
      activeProject: syncActiveProjectMeta(state.activeProject, workspace, state.assets),
    });
    return copy;
  },

  deleteFile: (fileId: string) => {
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

    const filteredHistory = state.navigationHistory.filter(
      (entry) => entry.fileId === null || Boolean(repaired.files[entry.fileId]),
    );
    const nextNav =
      filteredHistory.length > 0
        ? {
            navigationHistory: filteredHistory,
            navigationIndex: Math.min(state.navigationIndex, filteredHistory.length - 1),
          }
        : initialNavState(repaired);

    const nextActiveFile = repaired.activeFileId ? repaired.files[repaired.activeFileId] : null;
    set({
      ...present(repaired, state.assets),
      ...nextNav,
      missingPageState: null,
      previewMode:
        state.workspace.activeFileId === fileId || nextActiveFile?.language !== 'markdown'
          ? 'website'
          : state.previewMode,
      activeProject: syncActiveProjectMeta(state.activeProject, repaired, state.assets),
      lastDeletedFile: {
        file,
        index: oldIndex < 0 ? state.workspace.fileOrder.length : oldIndex,
        projectId: state.workspace.id,
      },
    });
    return true;
  },

  clearLastDeletedFile: () => set({ lastDeletedFile: null }),

  undoDeleteFile: () => {
    const state = get();
    const pending = state.lastDeletedFile;
    if (!pending) return false;
    if (pending.projectId !== state.workspace.id) {
      set({ lastDeletedFile: null });
      return false;
    }
    if (state.workspace.files[pending.file.id]) {
      set({ lastDeletedFile: null });
      return false;
    }
    const restored: ProjectFile = {
      ...pending.file,
      revision: (pending.file.revision || 1) + 1,
      updatedAt: Date.now(),
    };
    const files = { ...state.workspace.files, [restored.id]: restored };
    const fileOrder = [...state.workspace.fileOrder];
    const insertAt = Math.min(Math.max(0, pending.index), fileOrder.length);
    if (!fileOrder.includes(restored.id)) {
      fileOrder.splice(insertAt, 0, restored.id);
    }
    const workspace = repairWorkspace({
      ...state.workspace,
      files,
      fileOrder,
      activeFileId: restored.id,
      updatedAt: Date.now(),
    });
    set({
      ...present(workspace, state.assets),
      lastDeletedFile: null,
      activeProject: syncActiveProjectMeta(state.activeProject, workspace, state.assets),
    });
    return true;
  },

  moveFile: (fileId: string, targetIndex: number) => {
    const state = get();
    if (!state.workspace.files[fileId]) return false;
    const fileOrder = state.workspace.fileOrder.filter((id) => Boolean(state.workspace.files[id]));
    const fromIndex = fileOrder.indexOf(fileId);
    if (fromIndex === -1) return false;
    const clamped = Math.min(Math.max(0, Math.round(targetIndex)), fileOrder.length - 1);
    if (clamped === fromIndex) return false;
    fileOrder.splice(fromIndex, 1);
    fileOrder.splice(clamped, 0, fileId);
    const workspace: ProjectWorkspace = {
      ...state.workspace,
      fileOrder,
      updatedAt: Date.now(),
    };
    set({
      ...present(workspace, state.assets),
      activeProject: syncActiveProjectMeta(state.activeProject, workspace, state.assets),
    });
    return true;
  },
  };
}
