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
  projectExtension,
  ProjectPathError,
} from '@/services/project/project-paths';
import {
  cloneWorkspace,
  createDefaultWorkspace,
  createProjectFile,
  repairWorkspace,
  uniqueProjectPath,
} from '@/services/project/virtual-filesystem';
import { derivePreviewSources } from '@/services/project/preview-adapter';
import {
  describeStorageError,
  loadWorkspace,
  saveWorkspace,
} from '@/services/storage/workspace-repository';

interface WorkspaceState {
  workspace: ProjectWorkspace;
  /** Derived single-page preview inputs. Never mutate directly. */
  sources: SourceFiles;
  hydrated: boolean;
  persistenceEnabled: boolean;
  saveStatus: SaveStatus;
  saveError: string | null;
  lastSavedAt: number | null;
  hydrate: () => Promise<void>;
  setFileContent: (fileId: string, value: string) => void;
  createFile: (path: string, content?: string) => ProjectFile;
  renameFile: (fileId: string, path: string) => ProjectFile;
  duplicateFile: (fileId: string) => ProjectFile | null;
  deleteFile: (fileId: string) => boolean;
  selectFile: (fileId: string) => void;
  setEntryFile: (fileId: string) => boolean;
  applyImport: (files: ImportCandidate[], options: ImportApplyOptions) => ImportApplyResult;
  setWorkspace: (workspace: ProjectWorkspace) => void;
  resetWorkspace: () => Promise<void>;
  saveNow: (options?: { explicit?: boolean }) => Promise<boolean>;
}

let hydrationPromise: Promise<void> | null = null;

const initialWorkspace = createDefaultWorkspace();

function present(workspace: ProjectWorkspace): Pick<WorkspaceState, 'workspace' | 'sources'> {
  return {
    workspace,
    sources: derivePreviewSources(workspace),
  };
}

function firstFileId(workspace: ProjectWorkspace): string {
  return workspace.fileOrder[0] ?? '';
}

function withContent(workspace: ProjectWorkspace, fileId: string, content: string): ProjectWorkspace {
  const file = workspace.files[fileId];
  if (!file || file.content === content) return workspace;
  return {
    ...workspace,
    files: {
      ...workspace.files,
      [fileId]: { ...file, content, updatedAt: Date.now() },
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

  setFileContent: (fileId, value) => {
    const state = get();
    const next = withContent(state.workspace, fileId, value);
    if (next === state.workspace) return;
    set(present(next));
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
    const unique = uniqueProjectPath(state.workspace, normalized);
    const file = createProjectFile(unique, content, language);
    const fileOrder = [...state.workspace.fileOrder, file.id];
    const workspace: ProjectWorkspace = {
      ...state.workspace,
      files: { ...state.workspace.files, [file.id]: file },
      fileOrder,
      activeFileId: file.id,
      entryFileId:
        state.workspace.files[state.workspace.entryFileId]?.language === 'html'
          ? state.workspace.entryFileId
          : file.language === 'html'
            ? file.id
            : '',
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
    if (normalized === file.path) return file;
    for (const other of Object.values(state.workspace.files)) {
      if (other.id !== fileId && other.path === normalized) {
        throw new ProjectPathError('A file with that path already exists.');
      }
    }
    const updated: ProjectFile = { ...file, path: normalized, language, updatedAt: Date.now() };
    const workspace: ProjectWorkspace = {
      ...state.workspace,
      files: { ...state.workspace.files, [fileId]: updated },
      entryFileId:
        state.workspace.entryFileId === fileId && language !== 'html'
          ? ''
          : state.workspace.entryFileId,
    };
    set(present(workspace));
    return updated;
  },

  duplicateFile: (fileId) => {
    const state = get();
    const file = state.workspace.files[fileId];
    if (!file) return null;
    const path = uniqueProjectPath(state.workspace, file.path);
    const copy = createProjectFile(path, file.content, file.language);
    const index = state.workspace.fileOrder.indexOf(fileId);
    const fileOrder = [...state.workspace.fileOrder];
    fileOrder.splice(index === -1 ? fileOrder.length : index + 1, 0, copy.id);
    const workspace: ProjectWorkspace = {
      ...state.workspace,
      files: { ...state.workspace.files, [copy.id]: copy },
      fileOrder,
      activeFileId: copy.id,
    };
    set(present(workspace));
    return copy;
  },

  deleteFile: (fileId) => {
    const state = get();
    const file = state.workspace.files[fileId];
    if (!file) return false;
    if (state.workspace.fileOrder.length <= 1) return false;
    const files = { ...state.workspace.files };
    delete files[fileId];
    const fileOrder = state.workspace.fileOrder.filter((id) => id !== fileId);
    const activeFileId =
      state.workspace.activeFileId === fileId ? fileOrder[0] : state.workspace.activeFileId;
    const entryFileId =
      state.workspace.entryFileId === fileId ? '' : state.workspace.entryFileId;
    set(present(repairWorkspace({ files, fileOrder, activeFileId, entryFileId })));
    return true;
  },

  selectFile: (fileId) => {
    const state = get();
    if (!state.workspace.files[fileId] || state.workspace.activeFileId === fileId) return;
    set({ workspace: { ...state.workspace, activeFileId: fileId } });
  },

  setEntryFile: (fileId) => {
    const state = get();
    const file = state.workspace.files[fileId];
    if (!file || file.language !== 'html') return false;
    if (state.workspace.entryFileId === fileId) return true;
    set({ workspace: { ...state.workspace, entryFileId: fileId } });
    return true;
  },

  applyImport: (candidates, options) => {
    const state = get();
    let added = 0;
    let updated = 0;
    let skipped = 0;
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
        if (options.conflict !== 'overwrite') {
          skipped += 1;
          continue;
        }
        files[existing.id] = {
          ...existing,
          content: candidate.content,
          language,
          updatedAt: Date.now(),
        };
        updated += 1;
        continue;
      }
      const file = createProjectFile(normalized, candidate.content, language);
      files[file.id] = file;
      order.push(file.id);
      byPath.set(file.path, file);
      added += 1;
    }

    if (byPath.size === 0) {
      return { added, updated, skipped };
    }

    const entryPath = options.entryPath ?? null;
    let entryFileId = '';
    if (entryPath) {
      for (const file of Object.values(files)) {
        if (file.path === entryPath && file.language === 'html') {
          entryFileId = file.id;
          break;
        }
      }
    }
    if (!entryFileId) {
      const current = files[state.workspace.entryFileId];
      if (current && current.language === 'html' && order.includes(current.id)) {
        entryFileId = current.id;
      } else {
        entryFileId = order.find((id) => files[id]?.language === 'html') ?? '';
      }
    }
    const activeFileId = order.includes(state.workspace.activeFileId)
      ? state.workspace.activeFileId
      : order[0] ?? '';
    const workspace = repairWorkspace({
      files,
      fileOrder: order,
      activeFileId,
      entryFileId,
    });
    set(present(workspace));
    return { added, updated, skipped };
  },

  setWorkspace: (workspace) => {
    set(present(cloneWorkspace(workspace)));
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
