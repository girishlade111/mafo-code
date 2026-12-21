import { create } from 'zustand';
import type {
  ImportApplyOptions,
  ImportApplyResult,
  ImportAssetCandidate,
  ImportCandidate,
  PreviewMode,
  ProjectAssetMeta,
  ProjectAssetRecord,
  ProjectFile,
  ProjectRecord,
  ProjectWorkspace,
  SaveStatus,
  SourceFiles,
  StorageErrorKind,
  VirtualNavigationEntry,
} from '@/types';
import {
  classifyProjectAsset,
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
  createEmptyWorkspace,
  createProjectFile,
  estimateAssetsBytes,
  estimateWorkspaceSourceBytes,
  findCustom404Page,
  findFileById,
  findFileByPath,
  orderedProjectFiles,
  pathExists,
  repairWorkspace,
  resolveVirtualHtmlPage,
  uniqueProjectPath,
  WORKSPACE_RECORD_ID,
} from '@/services/project/virtual-filesystem';
import { derivePreviewBundle, type PreviewBundle } from '@/services/project/preview-adapter';
import {
  classifyStorageError,
  deleteAllProjectRecords,
  deleteProjectRecord,
  describeStorageError,
  duplicateProjectRecord,
  getActiveProjectIdPref,
  hasInitializedProjectsPref,
  listProjects,
  loadInitialProject,
  loadProject,
  markInitializedProjectsPref,
  ProjectStorageConflictError,
  renameProjectRecord,
  saveProject,
  setActiveProjectIdPref,
  type ProjectAssetMutations,
  type ProjectConflictKind,
} from '@/services/storage/workspace-repository';
import {
  applyMemoryAssetMutations,
  clearMemoryAssets,
  getAssetBlob,
  stripAssetBlob,
} from '@/services/storage/asset-repository';
import { isIndexedDbAvailable } from '@/services/storage/db';
import { CURRENT_SCHEMA_VERSION } from '@/services/project/virtual-filesystem';
import { runtimeAssetRegistry } from '@/services/runtime/asset-registry';
import {
  broadcastTabSync,
  subscribeTabSync,
  type TabSyncMessage,
} from '@/services/storage/tab-sync';
import { cancelPendingAutosave, flushPendingAutosave } from '@/hooks/useAutosave';
import { notify } from '@/stores/notification-store';
import { createId } from '@/utils/id';

interface PendingAssetOps {
  put: Map<string, ProjectAssetRecord>;
  deleteIds: Set<string>;
  replaceAll: boolean;
}

const deletedProjectIds = new Set<string>();
const inFlightSaves = new Map<string, number>();
const projectWriteQueues = new Map<string, Promise<unknown>>();
const pendingAssetOps = new Map<string, PendingAssetOps>();
let tabSyncUnsubscribe: (() => void) | null = null;
let lastNotifiedRemoteSaveAt = 0;

function enqueueProjectWrite<T>(projectId: string, task: () => Promise<T>): Promise<T> {
  const previous = projectWriteQueues.get(projectId) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(task);
  const tracked = next.then(
    () => undefined,
    () => undefined,
  ).finally(() => {
    if (projectWriteQueues.get(projectId) === tracked) {
      projectWriteQueues.delete(projectId);
    }
  });
  projectWriteQueues.set(projectId, tracked);
  return next;
}

function stagePendingAssetOps(
  projectId: string,
  ops: { put?: ProjectAssetRecord[]; deleteIds?: string[]; replaceAll?: boolean },
): void {
  let entry = pendingAssetOps.get(projectId);
  if (!entry || ops.replaceAll) {
    entry = { put: new Map(), deleteIds: new Set(), replaceAll: Boolean(ops.replaceAll) };
    pendingAssetOps.set(projectId, entry);
  }
  if (ops.deleteIds) {
    for (const id of ops.deleteIds) {
      entry.put.delete(id);
      if (!entry.replaceAll) entry.deleteIds.add(id);
    }
  }
  if (ops.put) {
    for (const rec of ops.put) {
      entry.deleteIds.delete(rec.id);
      entry.put.set(rec.id, rec);
    }
  }
}

function consumePendingAssetMutations(projectId: string): ProjectAssetMutations | undefined {
  const entry = pendingAssetOps.get(projectId);
  if (!entry) return undefined;
  return {
    put: entry.put.size > 0 ? [...entry.put.values()] : undefined,
    deleteIds: entry.deleteIds.size > 0 ? [...entry.deleteIds] : undefined,
    replaceAll: entry.replaceAll || undefined,
  };
}

export function resetWorkspaceRuntimeGuards(): void {
  deletedProjectIds.clear();
  inFlightSaves.clear();
  projectWriteQueues.clear();
  pendingAssetOps.clear();
  lastNotifiedRemoteSaveAt = 0;
}

const MAX_NAV_HISTORY = 200;

function appendNavEntry(
  history: VirtualNavigationEntry[],
  entry: VirtualNavigationEntry,
): { navigationHistory: VirtualNavigationEntry[]; navigationIndex: number } {
  const next = [...history, entry];
  const trimmed = next.length > MAX_NAV_HISTORY ? next.slice(next.length - MAX_NAV_HISTORY) : next;
  return {
    navigationHistory: trimmed,
    navigationIndex: trimmed.length - 1,
  };
}

export function handleRemoteTabMessage(message: TabSyncMessage): void {
  const state = useWorkspaceStore.getState();
  if (message.type === 'project-deleted') {
    deletedProjectIds.add(message.projectId);
    cancelPendingAutosave(message.projectId);
    void state.refreshProjects();
    if (state.activeProject?.id === message.projectId) {
      const msg =
        'This project was deleted in another browser tab. Export a ZIP or save as a new project to keep your edits.';
      useWorkspaceStore.setState({
        persistenceEnabled: false,
        saveStatus: 'error',
        saveError: msg,
        saveConflict: {
          kind: 'deleted',
          projectId: message.projectId,
          projectName: state.activeProject.name,
          message: msg,
        },
      });
      notify(
        'warning',
        'Current project was deleted in another browser tab. Export a ZIP or save as a new project to keep your work.',
      );
    }
    return;
  }

  if (message.type === 'all-projects-deleted') {
    for (const p of state.projects) deletedProjectIds.add(p.id);
    if (state.activeProject) deletedProjectIds.add(state.activeProject.id);
    cancelPendingAutosave();
    if (state.activeProject) {
      const msg =
        'Saved projects were cleared in another browser tab. Export a ZIP or save as a new project to keep this workspace.';
      useWorkspaceStore.setState({
        projects: [],
        persistenceEnabled: false,
        saveStatus: 'error',
        saveError: msg,
        saveConflict: {
          kind: 'deleted',
          projectId: state.activeProject.id,
          projectName: state.activeProject.name,
          message: msg,
        },
      });
      notify('warning', 'Saved projects were cleared in another tab. Export a ZIP or save as a new project.');
    } else {
      useWorkspaceStore.setState({ projects: [] });
    }
    return;
  }

  if (message.type === 'project-saved') {
    void state.refreshProjects();
    if (
      state.activeProject?.id === message.projectId &&
      message.updatedAt > (state.lastSavedAt ?? 0) &&
      message.updatedAt > lastNotifiedRemoteSaveAt
    ) {
      lastNotifiedRemoteSaveAt = message.updatedAt;
      const hasLocalEdits = state.workspace.updatedAt > (state.lastSavedAt ?? 0);
      if (hasLocalEdits) {
        cancelPendingAutosave(message.projectId);
        const msg =
          'This project was updated in another browser tab while you have unsaved edits. Save as a new project, export a ZIP, reload latest, or overwrite.';
        useWorkspaceStore.setState({
          saveStatus: 'error',
          saveError: msg,
          saveConflict: {
            kind: 'stale',
            projectId: message.projectId,
            projectName: state.activeProject.name,
            message: msg,
            remoteUpdatedAt: message.updatedAt,
          },
        });
      }
      notify(
        'warning',
        'This project was updated in another browser tab. Local edits were preserved to prevent overwriting newer changes.',
      );
    }
  }
}

interface WorkspaceState {
  activeProject: ProjectRecord | null;
  projects: ProjectRecord[];
  workspace: ProjectWorkspace;
  assets: Record<string, ProjectAssetMeta>;
  /** Derived page-aware preview bundle. Never mutate directly. */
  previewBundle: PreviewBundle;
  /** Derived single-page preview inputs. Never mutate directly. */
  sources: SourceFiles;
  navigationHistory: VirtualNavigationEntry[];
  navigationIndex: number;
  missingPageState: { requestedPath: string; fromPath: string } | null;
  currentQuery: string;
  currentHash: string;
  previewMode: PreviewMode;
  hydrated: boolean;
  persistenceEnabled: boolean;
  saveStatus: SaveStatus;
  saveError: string | null;
  saveErrorKind: StorageErrorKind | null;
  lastSavedAt: number | null;
  storageSyncCounter: number;
  saveConflict: {
    kind: ProjectConflictKind;
    projectId: string;
    projectName: string;
    message: string;
    remoteUpdatedAt?: number;
  } | null;
  hydrate: () => Promise<void>;
  dismissSaveConflict: () => void;
  saveAsNewProject: () => Promise<{ ok: boolean; error?: string }>;
  reloadActiveProjectFromStorage: () => Promise<{ ok: boolean; error?: string }>;
  overwriteProjectConflict: () => Promise<boolean>;
  refreshProjects: () => Promise<ProjectRecord[]>;
  getFileById: (fileId: string) => ProjectFile | null;
  getFileByPath: (path: string) => ProjectFile | null;
  getAssetById: (assetId: string) => ProjectAssetMeta | null;
  getAssetByPath: (path: string) => ProjectAssetMeta | null;
  setFileContent: (fileId: string, value: string) => void;
  updateFileContent: (fileId: string, value: string) => void;
  createFile: (path: string, content?: string) => ProjectFile;
  renameFile: (fileId: string, path: string) => ProjectFile;
  duplicateFile: (fileId: string, targetPath?: string) => ProjectFile | null;
  deleteFile: (fileId: string) => boolean;
  /** Restore the most recently deleted file (single-level undo). */
  undoDeleteFile: () => boolean;
  /** Move a file to a new position in the tab order. */
  moveFile: (fileId: string, targetIndex: number) => boolean;
  /** Last deleted file, kept for the undo toast. */
  lastDeletedFile: { file: ProjectFile; index: number; projectId: string } | null;
  clearLastDeletedFile: () => void;
  selectFile: (fileId: string) => void;
  setActiveFile: (fileId: string) => void;
  setPreviewMode: (mode: PreviewMode) => boolean;
  openMarkdownDocument: (fileId: string) => boolean;
  openWebsiteFromMarkdown: (fileId: string, options?: { query?: string; hash?: string }) => boolean;
  setEntryFile: (fileId: string) => boolean;
  setActiveWebsitePage: (fileId: string | null) => boolean;
  navigatePreview: (
    reference: string,
    options?: { fromPath?: string; replace?: boolean },
  ) => { status: 'navigated' | 'missing' | 'invalid'; path?: string };
  navigateBack: () => boolean;
  navigateForward: () => boolean;
  navigateHome: () => boolean;
  addAssets: (
    candidates: ImportAssetCandidate[],
    options?: { conflict?: 'skip' | 'overwrite' | 'rename' },
  ) => Promise<ImportApplyResult>;
  replaceAssetFile: (assetId: string, file: File) => Promise<ProjectAssetMeta | null>;
  renameAsset: (assetId: string, path: string) => Promise<ProjectAssetMeta>;
  deleteAsset: (assetId: string) => Promise<boolean>;
  mergeProject: (
    files: ImportCandidate[],
    options?: Omit<ImportApplyOptions, 'mode'>,
  ) => ImportApplyResult;
  replaceProject: (
    files: ImportCandidate[],
    options?: Omit<ImportApplyOptions, 'mode'>,
  ) => ImportApplyResult;
  applyImport: (
    files: ImportCandidate[],
    options: ImportApplyOptions,
    assets?: ImportAssetCandidate[],
  ) => Promise<ImportApplyResult> | ImportApplyResult;
  createNewProject: (options: {
    name: string;
    template: 'starter' | 'blank';
  }) => Promise<{ ok: boolean; error?: string }>;
  openProject: (projectId: string) => Promise<{ ok: boolean; error?: string }>;
  renameProject: (projectId: string, name: string) => Promise<boolean>;
  duplicateProject: (projectId: string, name: string) => Promise<ProjectRecord | null>;
  deleteProject: (projectId: string) => Promise<boolean>;
  deleteAllProjects: () => Promise<boolean>;
  setWorkspace: (workspace: ProjectWorkspace) => void;
  resetWorkspace: () => Promise<void>;
  saveNow: (options?: { explicit?: boolean; projectId?: string; forceOverwrite?: boolean }) => Promise<boolean>;
}

let hydrationPromise: Promise<void> | null = null;

function createStarterProjectRecord(
  workspace: ProjectWorkspace,
  name = 'Starter Project',
): ProjectRecord {
  const now = workspace.updatedAt || Date.now();
  return {
    id: workspace.id,
    name,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
    fileCount: workspace.fileOrder.length,
    assetCount: 0,
    estimatedByteSize: estimateWorkspaceSourceBytes(workspace),
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
}

function initialNavState(workspace: ProjectWorkspace): Pick<
  WorkspaceState,
  'navigationHistory' | 'navigationIndex' | 'missingPageState' | 'currentQuery' | 'currentHash'
> {
  const page = workspace.activeWebsitePageId
    ? workspace.files[workspace.activeWebsitePageId]
    : null;
  if (!page) {
    return {
      navigationHistory: [],
      navigationIndex: -1,
      missingPageState: null,
      currentQuery: '',
      currentHash: '',
    };
  }
  return {
    navigationHistory: [{ fileId: page.id, path: page.path, query: '', hash: '' }],
    navigationIndex: 0,
    missingPageState: null,
    currentQuery: '',
    currentHash: '',
  };
}

function present(
  workspace: ProjectWorkspace,
  assets: Record<string, ProjectAssetMeta>,
): Pick<WorkspaceState, 'workspace' | 'assets' | 'previewBundle' | 'sources'> {
  const previewBundle = derivePreviewBundle(workspace, assets);
  return {
    workspace,
    assets,
    previewBundle,
    sources: previewBundle.sources,
  };
}

function syncActiveProjectMeta(
  project: ProjectRecord | null,
  workspace: ProjectWorkspace,
  assets: Record<string, ProjectAssetMeta>,
): ProjectRecord | null {
  if (!project) return null;
  return {
    ...project,
    fileCount: workspace.fileOrder.length,
    assetCount: Object.keys(assets).length,
    estimatedByteSize:
      estimateWorkspaceSourceBytes(workspace) + estimateAssetsBytes(Object.values(assets)),
    updatedAt: workspace.updatedAt,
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

function assetsToMap(list: ProjectAssetMeta[]): Record<string, ProjectAssetMeta> {
  const map: Record<string, ProjectAssetMeta> = {};
  for (const item of list) map[item.id] = item;
  return map;
}

const initialWorkspace = createDefaultWorkspace();
const initialProject = createStarterProjectRecord(initialWorkspace);

export const useWorkspaceStore = create<WorkspaceState>()((set, get) => ({
  activeProject: initialProject,
  projects: [initialProject],
  ...present(initialWorkspace, {}),
  ...initialNavState(initialWorkspace),
  previewMode: 'website',
  hydrated: false,
  persistenceEnabled: false,
  saveStatus: 'loading',
  saveError: null,
  saveErrorKind: null,
  lastSavedAt: null,
  storageSyncCounter: 0,
  saveConflict: null,
  lastDeletedFile: null,

  hydrate: () => {
    if (!tabSyncUnsubscribe) {
      tabSyncUnsubscribe = subscribeTabSync(handleRemoteTabMessage);
    }
    if (hydrationPromise) return hydrationPromise;
    hydrationPromise = (async () => {
      const result = await loadInitialProject();
      if (result.status === 'found') {
        deletedProjectIds.delete(result.project.id);
        const assetsMap = assetsToMap(result.assets);
        const repaired = repairWorkspace(result.workspace);
        const projects = await listProjects();
        set({
          activeProject: result.project,
          projects,
          ...present(repaired, assetsMap),
          ...initialNavState(repaired),
          hydrated: true,
          persistenceEnabled: true,
          saveStatus: 'saved',
          lastSavedAt: result.project.updatedAt,
          saveError: null,
          saveErrorKind: null,
        });
        return;
      }

      if (result.status === 'empty') {
        if (hasInitializedProjectsPref() && getActiveProjectIdPref() === null) {
          const empty = createEmptyWorkspace(Date.now(), '');
          set({
            activeProject: null,
            projects: [],
            ...present(empty, {}),
            ...initialNavState(empty),
            hydrated: true,
            persistenceEnabled: true,
            saveStatus: 'idle',
            saveError: null,
            saveErrorKind: null,
          });
          return;
        }

        const workspace = createDefaultWorkspace(Date.now(), WORKSPACE_RECORD_ID);
        const starter = createStarterProjectRecord(workspace);
        deletedProjectIds.delete(starter.id);
        set({
          activeProject: starter,
          projects: [starter],
          ...present(workspace, {}),
          ...initialNavState(workspace),
          hydrated: true,
          persistenceEnabled: true,
          saveStatus: 'idle',
          saveError: null,
          saveErrorKind: null,
        });
        await get().saveNow({ explicit: true });
        return;
      }

      set({
        activeProject: initialProject,
        projects: [initialProject],
        ...present(createDefaultWorkspace(), {}),
        ...initialNavState(initialWorkspace),
        hydrated: true,
        persistenceEnabled: false,
        saveStatus: result.status === 'invalid' ? 'error' : 'unavailable',
        saveError:
          result.status === 'invalid'
            ? `${result.message} Existing local code was left untouched. Export a backup before saving.`
            : result.message,
        saveErrorKind: result.errorKind,
      });
    })();
    return hydrationPromise;
  },

  refreshProjects: async () => {
    const projects = await listProjects();
    set({ projects });
    return projects;
  },

  getFileById: (fileId) => findFileById(get().workspace, fileId),

  getFileByPath: (path) => {
    try {
      return findFileByPath(get().workspace, normalizeProjectPath(path));
    } catch {
      return null;
    }
  },

  getAssetById: (assetId) => get().assets[assetId] ?? null,

  getAssetByPath: (path) => {
    try {
      const normalized = normalizeProjectPath(path);
      return Object.values(get().assets).find((a) => a.path === normalized) ?? null;
    } catch {
      return null;
    }
  },

  setFileContent: (fileId, value) => {
    const state = get();
    const next = withContent(state.workspace, fileId, value);
    if (next === state.workspace) return;
    set({
      ...present(next, state.assets),
      activeProject: syncActiveProjectMeta(state.activeProject, next, state.assets),
    });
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

  moveFile: (fileId, targetIndex) => {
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

  selectFile: (fileId) => {
    const state = get();
    const file = state.workspace.files[fileId];
    if (!file) return;
    if (file.language === 'html') {
      const shouldUpdatePage =
        state.workspace.activeWebsitePageId !== fileId || state.missingPageState !== null;
      const nextWorkspace: ProjectWorkspace = {
        ...state.workspace,
        activeFileId: fileId,
        activeWebsitePageId: fileId,
      };
      if (shouldUpdatePage) {
        const nextEntry: VirtualNavigationEntry = {
          fileId: file.id,
          path: file.path,
          query: '',
          hash: '',
        };
        const history = state.navigationHistory.slice(0, state.navigationIndex + 1);
        const top = history[history.length - 1];
        const nav =
          !top || top.fileId !== file.id || top.missingRequestedPath
            ? appendNavEntry(history, nextEntry)
            : { navigationHistory: history, navigationIndex: history.length - 1 };
        set({
          ...present(nextWorkspace, state.assets),
          ...nav,
          missingPageState: null,
          currentQuery: '',
          currentHash: '',
          previewMode: 'website',
        });
      } else if (state.workspace.activeFileId !== fileId || state.previewMode !== 'website') {
        set({ workspace: nextWorkspace, previewMode: 'website' });
      }
      return;
    }

    if (state.workspace.activeFileId === fileId) return;
    set({
      workspace: {
        ...state.workspace,
        activeFileId: fileId,
      },
      // Switching editor tabs exits Markdown mode by default (Rules 3, 4, 8, 9).
      previewMode: 'website',
    });
  },

  setActiveFile: (fileId) => {
    get().selectFile(fileId);
  },

  setPreviewMode: (mode) => {
    const state = get();
    if (mode === 'markdown') {
      const active = state.workspace.activeFileId
        ? state.workspace.files[state.workspace.activeFileId]
        : null;
      if (!active || active.language !== 'markdown') {
        return false;
      }
      set({ previewMode: 'markdown' });
      return true;
    }
    set({ previewMode: 'website' });
    return true;
  },

  openMarkdownDocument: (fileId) => {
    const state = get();
    const target = state.workspace.files[fileId];
    if (!target || target.language !== 'markdown') return false;
    set({
      workspace: {
        ...state.workspace,
        activeFileId: target.id,
      },
      previewMode: 'markdown',
    });
    return true;
  },

  openWebsiteFromMarkdown: (fileId, options) => {
    const state = get();
    const target = state.workspace.files[fileId];
    if (!target || target.language !== 'html') return false;
    const history = state.navigationHistory.slice(0, state.navigationIndex + 1);
    const nextEntry: VirtualNavigationEntry = {
      fileId: target.id,
      path: target.path,
      query: options?.query ?? '',
      hash: options?.hash ?? '',
    };
    const top = history[history.length - 1];
    const nav =
      !top || top.fileId !== target.id || top.hash !== nextEntry.hash || top.missingRequestedPath
        ? appendNavEntry(history, nextEntry)
        : { navigationHistory: history, navigationIndex: history.length - 1 };
    set({
      ...present({ ...state.workspace, activeWebsitePageId: target.id }, state.assets),
      ...nav,
      missingPageState: null,
      currentQuery: nextEntry.query,
      currentHash: nextEntry.hash,
      previewMode: 'website',
    });
    return true;
  },

  setEntryFile: (fileId) => {
    const state = get();
    const file = state.workspace.files[fileId];
    if (!file || file.language !== 'html') return false;
    if (
      state.workspace.entryFileId === fileId &&
      state.workspace.activeWebsitePageId === fileId &&
      state.missingPageState === null
    ) {
      return true;
    }
    const next: ProjectWorkspace = {
      ...state.workspace,
      entryFileId: fileId,
      activeWebsitePageId: fileId,
      updatedAt: Date.now(),
    };
    const history = state.navigationHistory.slice(0, state.navigationIndex + 1);
    const nav = appendNavEntry(history, { fileId: file.id, path: file.path, query: '', hash: '' });
    set({
      ...present(next, state.assets),
      ...nav,
      missingPageState: null,
      currentQuery: '',
      currentHash: '',
    });
    return true;
  },

  setActiveWebsitePage: (fileId) => {
    const state = get();
    if (fileId === null) {
      if (state.workspace.activeWebsitePageId === null) return true;
      set(present({ ...state.workspace, activeWebsitePageId: null }, state.assets));
      return true;
    }
    const file = state.workspace.files[fileId];
    if (!file || file.language !== 'html') return false;
    const history = state.navigationHistory.slice(0, state.navigationIndex + 1);
    const top = history[history.length - 1];
    const nav =
      !top || top.fileId !== file.id || top.missingRequestedPath
        ? appendNavEntry(history, { fileId: file.id, path: file.path, query: '', hash: '' })
        : { navigationHistory: history, navigationIndex: history.length - 1 };
    set({
      ...present({ ...state.workspace, activeWebsitePageId: fileId }, state.assets),
      ...nav,
      missingPageState: null,
      currentQuery: '',
      currentHash: '',
    });
    return true;
  },

  navigatePreview: (reference, options) => {
    const state = get();
    const currentPage = state.workspace.activeWebsitePageId
      ? state.workspace.files[state.workspace.activeWebsitePageId]
      : null;
    const fromPath =
      options?.fromPath ??
      state.missingPageState?.fromPath ??
      currentPage?.path ??
      'index.html';

    const resolved = resolveVirtualHtmlPage(state.workspace, reference, fromPath);
    if (!resolved) {
      return { status: 'invalid' };
    }

    if (resolved.file) {
      const target = resolved.file;
      const nextEntry: VirtualNavigationEntry = {
        fileId: target.id,
        path: target.path,
        query: resolved.query,
        hash: resolved.hash,
      };
      const baseHistory = options?.replace
        ? state.navigationHistory.slice(0, Math.max(0, state.navigationIndex))
        : state.navigationHistory.slice(0, state.navigationIndex + 1);
      const nav = appendNavEntry(baseHistory, nextEntry);
      const nextWorkspace: ProjectWorkspace = {
        ...state.workspace,
        activeWebsitePageId: target.id,
      };
      set({
        ...present(nextWorkspace, state.assets),
        ...nav,
        missingPageState: null,
        currentQuery: resolved.query,
        currentHash: resolved.hash,
      });
      return { status: 'navigated', path: target.path };
    }

    // Missing local HTML page: never touch host routes.
    const custom404 = findCustom404Page(state.workspace);
    const missingInfo = {
      requestedPath: resolved.requestedPath,
      fromPath,
    };
    const nextEntry: VirtualNavigationEntry = {
      fileId: custom404?.id ?? null,
      path: custom404?.path ?? resolved.requestedPath,
      query: resolved.query,
      hash: resolved.hash,
      missingRequestedPath: resolved.requestedPath,
      fromPath,
    };
    const baseHistory = options?.replace
      ? state.navigationHistory.slice(0, Math.max(0, state.navigationIndex))
      : state.navigationHistory.slice(0, state.navigationIndex + 1);
    const nav = appendNavEntry(baseHistory, nextEntry);

    if (custom404) {
      const nextWorkspace: ProjectWorkspace = {
        ...state.workspace,
        activeWebsitePageId: custom404.id,
      };
      set({
        ...present(nextWorkspace, state.assets),
        ...nav,
        missingPageState: missingInfo,
        currentQuery: resolved.query,
        currentHash: resolved.hash,
      });
    } else {
      set({
        ...nav,
        missingPageState: missingInfo,
        currentQuery: resolved.query,
        currentHash: resolved.hash,
      });
    }
    return { status: 'missing', path: resolved.requestedPath };
  },

  navigateBack: () => {
    const state = get();
    if (state.navigationIndex <= 0) return false;
    const nextIndex = state.navigationIndex - 1;
    const entry = state.navigationHistory[nextIndex];
    if (!entry) return false;
    if (entry.missingRequestedPath && !entry.fileId) {
      set({
        navigationIndex: nextIndex,
        missingPageState: {
          requestedPath: entry.missingRequestedPath,
          fromPath: entry.fromPath ?? 'index.html',
        },
        currentQuery: entry.query,
        currentHash: entry.hash,
      });
      return true;
    }
    const targetFile = entry.fileId ? state.workspace.files[entry.fileId] : null;
    if (!targetFile) return false;
    const nextWorkspace = { ...state.workspace, activeWebsitePageId: targetFile.id };
    set({
      ...present(nextWorkspace, state.assets),
      navigationIndex: nextIndex,
      missingPageState: entry.missingRequestedPath
        ? {
            requestedPath: entry.missingRequestedPath,
            fromPath: entry.fromPath ?? 'index.html',
          }
        : null,
      currentQuery: entry.query,
      currentHash: entry.hash,
    });
    return true;
  },

  navigateForward: () => {
    const state = get();
    if (state.navigationIndex >= state.navigationHistory.length - 1) return false;
    const nextIndex = state.navigationIndex + 1;
    const entry = state.navigationHistory[nextIndex];
    if (!entry) return false;
    if (entry.missingRequestedPath && !entry.fileId) {
      set({
        navigationIndex: nextIndex,
        missingPageState: {
          requestedPath: entry.missingRequestedPath,
          fromPath: entry.fromPath ?? 'index.html',
        },
        currentQuery: entry.query,
        currentHash: entry.hash,
      });
      return true;
    }
    const targetFile = entry.fileId ? state.workspace.files[entry.fileId] : null;
    if (!targetFile) return false;
    const nextWorkspace = { ...state.workspace, activeWebsitePageId: targetFile.id };
    set({
      ...present(nextWorkspace, state.assets),
      navigationIndex: nextIndex,
      missingPageState: entry.missingRequestedPath
        ? {
            requestedPath: entry.missingRequestedPath,
            fromPath: entry.fromPath ?? 'index.html',
          }
        : null,
      currentQuery: entry.query,
      currentHash: entry.hash,
    });
    return true;
  },

  navigateHome: () => {
    const state = get();
    const entryId = state.workspace.entryFileId;
    if (!entryId || !state.workspace.files[entryId]) return false;
    return get().setActiveWebsitePage(entryId);
  },

  addAssets: async (candidates, options) => {
    const initial = get();
    const projectId = initial.workspace.id;
    if (!projectId || !initial.activeProject || deletedProjectIds.has(projectId)) {
      throw new ProjectStorageConflictError(
        'deleted',
        'This project no longer exists in local storage.',
      );
    }

    return enqueueProjectWrite(projectId, async () => {
      const state = get();
      if (!state.activeProject || state.workspace.id !== projectId || deletedProjectIds.has(projectId)) {
        throw new ProjectStorageConflictError(
          'deleted',
          'This project was deleted in another browser tab. Export a ZIP or save as a new project to keep your edits.',
        );
      }
      if (state.saveConflict) {
        throw new ProjectStorageConflictError(
          state.saveConflict.kind,
          state.saveConflict.message,
          state.saveConflict.remoteUpdatedAt,
        );
      }

      const conflictAction = options?.conflict ?? 'overwrite';
      const now = Date.now();
      const nextAssets = { ...state.assets };
      const toSave: ProjectAssetRecord[] = [];
      const expectedAssetRevisions: Record<string, number> = {};
      const invalidatedIds: string[] = [];
      let added = 0;
      let updated = 0;
      let skipped = 0;
      let renamed = 0;

      for (const candidate of candidates) {
        let normalized: string;
        try {
          normalized = normalizeProjectPath(candidate.path);
        } catch {
          skipped += 1;
          continue;
        }
        if (findFileByPath(state.workspace, normalized)) {
          skipped += 1;
          continue;
        }

        const existing = Object.values(nextAssets).find((a) => a.path === normalized);
        if (existing) {
          if (conflictAction === 'skip') {
            skipped += 1;
            continue;
          }
          if (conflictAction === 'rename') {
            const unique = uniqueProjectPath(state.workspace, normalized, nextAssets);
            const id = createId('asset');
            const record: ProjectAssetRecord = {
              id,
              projectId,
              name: projectBasename(unique),
              path: unique,
              category: candidate.category,
              mimeType: candidate.mimeType,
              byteSize: candidate.byteSize,
              revision: 1,
              createdAt: now,
              updatedAt: now,
              blob: candidate.blob,
            };
            nextAssets[id] = stripAssetBlob(record);
            toSave.push(record);
            renamed += 1;
            added += 1;
            continue;
          }
          const updatedRecord: ProjectAssetRecord = {
            ...existing,
            category: candidate.category,
            mimeType: candidate.mimeType,
            byteSize: candidate.byteSize,
            revision: existing.revision + 1,
            updatedAt: now,
            blob: candidate.blob,
          };
          expectedAssetRevisions[existing.id] = existing.revision;
          nextAssets[existing.id] = stripAssetBlob(updatedRecord);
          toSave.push(updatedRecord);
          invalidatedIds.push(existing.id);
          updated += 1;
          continue;
        }

        const id = createId('asset');
        const record: ProjectAssetRecord = {
          id,
          projectId,
          name: projectBasename(normalized),
          path: normalized,
          category: candidate.category,
          mimeType: candidate.mimeType,
          byteSize: candidate.byteSize,
          revision: 1,
          createdAt: now,
          updatedAt: now,
          blob: candidate.blob,
        };
        nextAssets[id] = stripAssetBlob(record);
        toSave.push(record);
        added += 1;
      }

      if (toSave.length === 0) {
        return { added, updated, skipped, renamed };
      }

      cancelPendingAutosave(projectId);
      const nextAssetMetas = Object.values(nextAssets);
      const workspaceSnapshot = cloneWorkspace(state.workspace);
      const projectSnapshot = { ...state.activeProject };

      if (!isIndexedDbAvailable() && !state.persistenceEnabled) {
        applyMemoryAssetMutations({ projectId, put: toSave });
        for (const id of invalidatedIds) runtimeAssetRegistry.invalidateAsset(projectId, id);
        set({
          ...present(state.workspace, nextAssets),
          activeProject: syncActiveProjectMeta(state.activeProject, state.workspace, nextAssets),
        });
        return { added, updated, skipped, renamed };
      }

      const pendingMutations = consumePendingAssetMutations(projectId);
      const mergedPut = new Map<string, ProjectAssetRecord>();
      for (const rec of pendingMutations?.put ?? []) mergedPut.set(rec.id, rec);
      for (const rec of toSave) mergedPut.set(rec.id, rec);

      set({ saveStatus: 'saving', saveError: null, saveErrorKind: null });

      try {
        const savedProject = await saveProject(projectSnapshot, workspaceSnapshot, nextAssetMetas, {
          updateLastOpened: false,
          requireExisting: state.lastSavedAt !== null,
          expectedUpdatedAt: state.lastSavedAt,
          assetMutations: {
            put: [...mergedPut.values()],
            deleteIds: pendingMutations?.deleteIds,
            replaceAll: pendingMutations?.replaceAll,
            expectedAssetRevisions:
              Object.keys(expectedAssetRevisions).length > 0 ? expectedAssetRevisions : undefined,
          },
        });
        pendingAssetOps.delete(projectId);
        for (const id of invalidatedIds) runtimeAssetRegistry.invalidateAsset(projectId, id);
        const projects = await listProjects();
        const latest = get();
        const latestWs = latest.workspace.id === projectId ? latest.workspace : workspaceSnapshot;
        set({
          ...present(latestWs, nextAssets),
          activeProject: syncActiveProjectMeta(savedProject, latestWs, nextAssets),
          projects,
          saveStatus: 'saved',
          lastSavedAt: savedProject.updatedAt,
          persistenceEnabled: true,
          saveError: null,
          saveErrorKind: null,
          saveConflict: null,
        });
        broadcastTabSync({
          type: 'project-saved',
          projectId,
          updatedAt: savedProject.updatedAt,
        });
        return { added, updated, skipped, renamed };
      } catch (error) {
        if (error instanceof ProjectStorageConflictError) {
          cancelPendingAutosave(projectId);
          applyMemoryAssetMutations({ projectId, put: toSave });
          stagePendingAssetOps(projectId, { put: toSave });
          if (error.kind === 'deleted') {
            deletedProjectIds.add(projectId);
          }
          set({
            ...present(state.workspace, nextAssets),
            activeProject: syncActiveProjectMeta(state.activeProject, state.workspace, nextAssets),
            persistenceEnabled: error.kind === 'deleted' ? false : state.persistenceEnabled,
            saveStatus: 'error',
            saveError: error.message,
            saveErrorKind: null,
            saveConflict: {
              kind: error.kind,
              projectId,
              projectName: projectSnapshot.name,
              message: error.message,
              remoteUpdatedAt: error.remoteUpdatedAt,
            },
          });
          void get().refreshProjects();
          notify('warning', error.message);
          throw error;
        }
        const kind = classifyStorageError(error);
        const msg = describeStorageError(error);
        set({
          saveStatus: kind === 'security' || kind === 'unavailable' ? 'unavailable' : 'error',
          saveError: msg,
          saveErrorKind: kind,
        });
        throw new Error(msg);
      }
    });
  },

  replaceAssetFile: async (assetId, file) => {
    const initial = get();
    const initialExisting = initial.assets[assetId];
    if (!initialExisting) return null;
    const projectId = initialExisting.projectId;
    if (!initial.activeProject || initial.workspace.id !== projectId || deletedProjectIds.has(projectId)) {
      throw new ProjectStorageConflictError(
        'deleted',
        'This project no longer exists in local storage.',
      );
    }

    return enqueueProjectWrite(projectId, async () => {
      const state = get();
      const existing = state.assets[assetId];
      if (!existing) return null;
      if (!state.activeProject || state.workspace.id !== projectId || deletedProjectIds.has(projectId)) {
        throw new ProjectStorageConflictError(
          'deleted',
          'This project was deleted in another browser tab. Export a ZIP or save as a new project to keep your edits.',
        );
      }
      if (state.saveConflict) {
        throw new ProjectStorageConflictError(
          state.saveConflict.kind,
          state.saveConflict.message,
          state.saveConflict.remoteUpdatedAt,
        );
      }

      const spec = classifyProjectAsset(file.name);
      const now = Date.now();
      const record: ProjectAssetRecord = {
        ...existing,
        mimeType: spec?.mimeType ?? existing.mimeType,
        byteSize: file.size,
        revision: existing.revision + 1,
        updatedAt: now,
        blob: file,
      };
      const nextAssets = { ...state.assets, [assetId]: stripAssetBlob(record) };

      cancelPendingAutosave(projectId);

      if (!isIndexedDbAvailable() && !state.persistenceEnabled) {
        applyMemoryAssetMutations({ projectId, put: [record] });
        runtimeAssetRegistry.invalidateAsset(projectId, assetId);
        set({
          ...present(state.workspace, nextAssets),
          activeProject: syncActiveProjectMeta(state.activeProject, state.workspace, nextAssets),
        });
        return nextAssets[assetId];
      }

      const pendingMutations = consumePendingAssetMutations(projectId);
      const mergedPut = new Map<string, ProjectAssetRecord>();
      for (const rec of pendingMutations?.put ?? []) mergedPut.set(rec.id, rec);
      mergedPut.set(record.id, record);

      set({ saveStatus: 'saving', saveError: null, saveErrorKind: null });

      try {
        const savedProject = await saveProject(
          { ...state.activeProject },
          cloneWorkspace(state.workspace),
          Object.values(nextAssets),
          {
            updateLastOpened: false,
            requireExisting: state.lastSavedAt !== null,
            expectedUpdatedAt: state.lastSavedAt,
            assetMutations: {
              put: [...mergedPut.values()],
              deleteIds: pendingMutations?.deleteIds,
              replaceAll: pendingMutations?.replaceAll,
              expectedAssetRevisions: { [existing.id]: existing.revision },
            },
          },
        );
        pendingAssetOps.delete(projectId);
        runtimeAssetRegistry.invalidateAsset(projectId, assetId);
        const projects = await listProjects();
        const latest = get();
        const latestWs = latest.workspace.id === projectId ? latest.workspace : state.workspace;
        set({
          ...present(latestWs, nextAssets),
          activeProject: syncActiveProjectMeta(savedProject, latestWs, nextAssets),
          projects,
          saveStatus: 'saved',
          lastSavedAt: savedProject.updatedAt,
          persistenceEnabled: true,
          saveError: null,
          saveErrorKind: null,
          saveConflict: null,
        });
        broadcastTabSync({
          type: 'project-saved',
          projectId,
          updatedAt: savedProject.updatedAt,
        });
        return nextAssets[assetId];
      } catch (error) {
        if (error instanceof ProjectStorageConflictError) {
          cancelPendingAutosave(projectId);
          applyMemoryAssetMutations({ projectId, put: [record] });
          stagePendingAssetOps(projectId, { put: [record] });
          if (error.kind === 'deleted') {
            deletedProjectIds.add(projectId);
          }
          set({
            ...present(state.workspace, nextAssets),
            activeProject: syncActiveProjectMeta(state.activeProject, state.workspace, nextAssets),
            persistenceEnabled: error.kind === 'deleted' ? false : state.persistenceEnabled,
            saveStatus: 'error',
            saveError: error.message,
            saveErrorKind: null,
            saveConflict: {
              kind: error.kind,
              projectId,
              projectName: state.activeProject.name,
              message: error.message,
              remoteUpdatedAt: error.remoteUpdatedAt,
            },
          });
          void get().refreshProjects();
          notify('warning', error.message);
          throw error;
        }
        const kind = classifyStorageError(error);
        const msg = describeStorageError(error);
        set({
          saveStatus: kind === 'security' || kind === 'unavailable' ? 'unavailable' : 'error',
          saveError: msg,
          saveErrorKind: kind,
        });
        throw new Error(msg);
      }
    });
  },

  renameAsset: async (assetId, path) => {
    const initial = get();
    const initialExisting = initial.assets[assetId];
    if (!initialExisting) throw new ProjectPathError('That asset no longer exists.');
    const normalized = normalizeProjectPath(path);
    const spec = classifyProjectAsset(normalized);
    if (!spec) {
      throw new ProjectPathError(
        `Unsupported asset extension: ${projectExtension(normalized) || 'none'}.`,
      );
    }
    if (spec.category !== initialExisting.category) {
      throw new ProjectPathError('Cannot change asset category during rename.');
    }
    if (normalized === initialExisting.path) return initialExisting;
    if (pathExists(initial.workspace, normalized, initial.assets)) {
      throw new ProjectPathError('A file or asset with that path already exists.');
    }
    const projectId = initialExisting.projectId;
    if (!initial.activeProject || initial.workspace.id !== projectId || deletedProjectIds.has(projectId)) {
      throw new ProjectStorageConflictError(
        'deleted',
        'This project no longer exists in local storage.',
      );
    }

    return enqueueProjectWrite(projectId, async () => {
      const state = get();
      const existing = state.assets[assetId];
      if (!existing) throw new ProjectPathError('That asset no longer exists.');
      if (!state.activeProject || state.workspace.id !== projectId || deletedProjectIds.has(projectId)) {
        throw new ProjectStorageConflictError(
          'deleted',
          'This project was deleted in another browser tab. Export a ZIP or save as a new project to keep your edits.',
        );
      }
      if (state.saveConflict) {
        throw new ProjectStorageConflictError(
          state.saveConflict.kind,
          state.saveConflict.message,
          state.saveConflict.remoteUpdatedAt,
        );
      }
      if (normalized === existing.path) return existing;
      if (pathExists(state.workspace, normalized, state.assets)) {
        throw new ProjectPathError('A file or asset with that path already exists.');
      }
      const blob = await getAssetBlob(assetId);
      if (!blob) throw new Error('Asset data could not be loaded.');
      const now = Date.now();
      const record: ProjectAssetRecord = {
        ...existing,
        name: projectBasename(normalized),
        path: normalized,
        mimeType: spec.mimeType,
        revision: existing.revision + 1,
        updatedAt: now,
        blob,
      };
      const nextAssets = { ...state.assets, [assetId]: stripAssetBlob(record) };

      cancelPendingAutosave(projectId);

      if (!isIndexedDbAvailable() && !state.persistenceEnabled) {
        applyMemoryAssetMutations({ projectId, put: [record] });
        runtimeAssetRegistry.invalidateAsset(projectId, assetId);
        set({
          ...present(state.workspace, nextAssets),
          activeProject: syncActiveProjectMeta(state.activeProject, state.workspace, nextAssets),
        });
        return nextAssets[assetId];
      }

      const pendingMutations = consumePendingAssetMutations(projectId);
      const mergedPut = new Map<string, ProjectAssetRecord>();
      for (const rec of pendingMutations?.put ?? []) mergedPut.set(rec.id, rec);
      mergedPut.set(record.id, record);

      set({ saveStatus: 'saving', saveError: null, saveErrorKind: null });

      try {
        const savedProject = await saveProject(
          { ...state.activeProject },
          cloneWorkspace(state.workspace),
          Object.values(nextAssets),
          {
            updateLastOpened: false,
            requireExisting: state.lastSavedAt !== null,
            expectedUpdatedAt: state.lastSavedAt,
            assetMutations: {
              put: [...mergedPut.values()],
              deleteIds: pendingMutations?.deleteIds,
              replaceAll: pendingMutations?.replaceAll,
              expectedAssetRevisions: { [existing.id]: existing.revision },
            },
          },
        );
        pendingAssetOps.delete(projectId);
        runtimeAssetRegistry.invalidateAsset(projectId, assetId);
        const projects = await listProjects();
        const latest = get();
        const latestWs = latest.workspace.id === projectId ? latest.workspace : state.workspace;
        set({
          ...present(latestWs, nextAssets),
          activeProject: syncActiveProjectMeta(savedProject, latestWs, nextAssets),
          projects,
          saveStatus: 'saved',
          lastSavedAt: savedProject.updatedAt,
          persistenceEnabled: true,
          saveError: null,
          saveErrorKind: null,
          saveConflict: null,
        });
        broadcastTabSync({
          type: 'project-saved',
          projectId,
          updatedAt: savedProject.updatedAt,
        });
        return nextAssets[assetId];
      } catch (error) {
        if (error instanceof ProjectStorageConflictError) {
          cancelPendingAutosave(projectId);
          applyMemoryAssetMutations({ projectId, put: [record] });
          stagePendingAssetOps(projectId, { put: [record] });
          if (error.kind === 'deleted') {
            deletedProjectIds.add(projectId);
          }
          set({
            ...present(state.workspace, nextAssets),
            activeProject: syncActiveProjectMeta(state.activeProject, state.workspace, nextAssets),
            persistenceEnabled: error.kind === 'deleted' ? false : state.persistenceEnabled,
            saveStatus: 'error',
            saveError: error.message,
            saveErrorKind: null,
            saveConflict: {
              kind: error.kind,
              projectId,
              projectName: state.activeProject.name,
              message: error.message,
              remoteUpdatedAt: error.remoteUpdatedAt,
            },
          });
          void get().refreshProjects();
          notify('warning', error.message);
          throw error;
        }
        const kind = classifyStorageError(error);
        const msg = describeStorageError(error);
        set({
          saveStatus: kind === 'security' || kind === 'unavailable' ? 'unavailable' : 'error',
          saveError: msg,
          saveErrorKind: kind,
        });
        throw new Error(msg);
      }
    });
  },

  deleteAsset: async (assetId) => {
    const initial = get();
    const initialExisting = initial.assets[assetId];
    if (!initialExisting) return false;
    const projectId = initialExisting.projectId;
    if (!initial.activeProject || initial.workspace.id !== projectId || deletedProjectIds.has(projectId)) {
      throw new ProjectStorageConflictError(
        'deleted',
        'This project no longer exists in local storage.',
      );
    }

    return enqueueProjectWrite(projectId, async () => {
      const state = get();
      const existing = state.assets[assetId];
      if (!existing) return false;
      if (!state.activeProject || state.workspace.id !== projectId || deletedProjectIds.has(projectId)) {
        throw new ProjectStorageConflictError(
          'deleted',
          'This project was deleted in another browser tab. Export a ZIP or save as a new project to keep your edits.',
        );
      }
      if (state.saveConflict) {
        throw new ProjectStorageConflictError(
          state.saveConflict.kind,
          state.saveConflict.message,
          state.saveConflict.remoteUpdatedAt,
        );
      }

      const nextAssets = { ...state.assets };
      delete nextAssets[assetId];
      cancelPendingAutosave(projectId);

      if (!isIndexedDbAvailable() && !state.persistenceEnabled) {
        applyMemoryAssetMutations({ projectId, deleteIds: [assetId] });
        runtimeAssetRegistry.invalidateAsset(projectId, assetId);
        set({
          ...present(state.workspace, nextAssets),
          activeProject: syncActiveProjectMeta(state.activeProject, state.workspace, nextAssets),
        });
        return true;
      }

      const pendingMutations = consumePendingAssetMutations(projectId);
      const mergedDeleteIds = new Set(pendingMutations?.deleteIds ?? []);
      mergedDeleteIds.add(assetId);
      const mergedPut = (pendingMutations?.put ?? []).filter((rec) => rec.id !== assetId);

      set({ saveStatus: 'saving', saveError: null, saveErrorKind: null });

      try {
        const savedProject = await saveProject(
          { ...state.activeProject },
          cloneWorkspace(state.workspace),
          Object.values(nextAssets),
          {
            updateLastOpened: false,
            requireExisting: state.lastSavedAt !== null,
            expectedUpdatedAt: state.lastSavedAt,
            assetMutations: {
              put: mergedPut.length > 0 ? mergedPut : undefined,
              deleteIds: [...mergedDeleteIds],
              replaceAll: pendingMutations?.replaceAll,
              expectedAssetRevisions: { [existing.id]: existing.revision },
            },
          },
        );
        pendingAssetOps.delete(projectId);
        runtimeAssetRegistry.invalidateAsset(projectId, assetId);
        const projects = await listProjects();
        const latest = get();
        const latestWs = latest.workspace.id === projectId ? latest.workspace : state.workspace;
        set({
          ...present(latestWs, nextAssets),
          activeProject: syncActiveProjectMeta(savedProject, latestWs, nextAssets),
          projects,
          saveStatus: 'saved',
          lastSavedAt: savedProject.updatedAt,
          persistenceEnabled: true,
          saveError: null,
          saveErrorKind: null,
          saveConflict: null,
        });
        broadcastTabSync({
          type: 'project-saved',
          projectId,
          updatedAt: savedProject.updatedAt,
        });
        return true;
      } catch (error) {
        if (error instanceof ProjectStorageConflictError) {
          cancelPendingAutosave(projectId);
          stagePendingAssetOps(projectId, { deleteIds: [assetId] });
          if (error.kind === 'deleted') {
            deletedProjectIds.add(projectId);
          }
          set({
            ...present(state.workspace, nextAssets),
            activeProject: syncActiveProjectMeta(state.activeProject, state.workspace, nextAssets),
            persistenceEnabled: error.kind === 'deleted' ? false : state.persistenceEnabled,
            saveStatus: 'error',
            saveError: error.message,
            saveErrorKind: null,
            saveConflict: {
              kind: error.kind,
              projectId,
              projectName: state.activeProject.name,
              message: error.message,
              remoteUpdatedAt: error.remoteUpdatedAt,
            },
          });
          void get().refreshProjects();
          notify('warning', error.message);
          throw error;
        }
        const kind = classifyStorageError(error);
        const msg = describeStorageError(error);
        set({
          saveStatus: kind === 'security' || kind === 'unavailable' ? 'unavailable' : 'error',
          saveError: msg,
          saveErrorKind: kind,
        });
        throw new Error(msg);
      }
    });
  },

  mergeProject: (candidates, options = { conflict: 'skip' }) =>
    get().applyImport(candidates, { ...options, mode: 'merge' }) as ImportApplyResult,

  replaceProject: (candidates, options = { conflict: 'overwrite' }) =>
    get().applyImport(candidates, { ...options, mode: 'replace' }) as ImportApplyResult,

  applyImport: (candidates, options, assetCandidates = []) => {
    const state = get();

    if (options.mode === 'new-project') {
      return (async () => {
        await flushPendingAutosave(state.workspace.id);
        const now = Date.now();
        const projectId = createId('proj');
        const projectName = options.projectName?.trim() || 'Imported Project';
        const files: Record<string, ProjectFile> = {};
        const order: string[] = [];
        const byPath = new Map<string, ProjectFile>();
        let added = 0;
        let skipped = 0;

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
          if (byPath.has(normalized)) {
            skipped += 1;
            continue;
          }
          const file = createProjectFile(normalized, candidate.content, language, now);
          files[file.id] = file;
          order.push(file.id);
          byPath.set(file.path, file);
          added += 1;
        }

        const assetRecords: ProjectAssetRecord[] = [];
        const assetMap: Record<string, ProjectAssetMeta> = {};
        const seenAssetPaths = new Set<string>();
        for (const asset of assetCandidates) {
          let normalized: string;
          try {
            normalized = normalizeProjectPath(asset.path);
          } catch {
            skipped += 1;
            continue;
          }
          if (byPath.has(normalized) || seenAssetPaths.has(normalized)) {
            skipped += 1;
            continue;
          }
          seenAssetPaths.add(normalized);
          const id = createId('asset');
          const rec: ProjectAssetRecord = {
            id,
            projectId,
            name: projectBasename(normalized),
            path: normalized,
            category: asset.category,
            mimeType: asset.mimeType,
            byteSize: asset.byteSize,
            revision: 1,
            createdAt: now,
            updatedAt: now,
            blob: asset.blob,
          };
          assetRecords.push(rec);
          assetMap[id] = stripAssetBlob(rec);
          added += 1;
        }

        const ordered = order.map((id) => files[id]).filter(Boolean);
        let entryFileId: string | null = null;
        if (options.entryPath) {
          entryFileId =
            ordered.find((f) => f.path === options.entryPath && f.language === 'html')?.id ?? null;
        }
        if (!entryFileId) entryFileId = chooseEntryFileId(ordered);
        const activeFileId = entryFileId ?? order[0] ?? null;

        const workspace = repairWorkspace({
          id: projectId,
          schemaVersion: CURRENT_SCHEMA_VERSION,
          files,
          fileOrder: order,
          activeFileId,
          entryFileId,
          activeWebsitePageId: entryFileId,
          updatedAt: now,
        });

        const assetMetas = Object.values(assetMap);
        const project: ProjectRecord = {
          id: projectId,
          name: projectName,
          createdAt: now,
          updatedAt: now,
          lastOpenedAt: now,
          fileCount: workspace.fileOrder.length,
          assetCount: assetMetas.length,
          estimatedByteSize:
            estimateWorkspaceSourceBytes(workspace) + estimateAssetsBytes(assetMetas),
          schemaVersion: CURRENT_SCHEMA_VERSION,
        };

        deletedProjectIds.delete(projectId);
        if (state.activeProject) {
          runtimeAssetRegistry.cleanupProject(state.activeProject.id);
        }

        try {
          const savedProject = await saveProject(project, workspace, assetMetas, {
            updateLastOpened: true,
            assetMutations: assetRecords.length > 0 ? { put: assetRecords } : undefined,
          });
          setActiveProjectIdPref(savedProject.id);
          const projects = await listProjects();
          set({
            activeProject: savedProject,
            projects,
            ...present(workspace, assetMap),
            ...initialNavState(workspace),
            previewMode: 'website',
            persistenceEnabled: true,
            saveStatus: 'saved',
            saveError: null,
            saveErrorKind: null,
            lastSavedAt: savedProject.updatedAt,
            saveConflict: null,
          });
        } catch (error) {
          applyMemoryAssetMutations({ projectId, put: assetRecords });
          set({
            activeProject: project,
            ...present(workspace, assetMap),
            ...initialNavState(workspace),
            previewMode: 'website',
            saveStatus: 'error',
            saveError: describeStorageError(error),
            saveErrorKind: classifyStorageError(error),
          });
        }

        return { added, updated: 0, skipped, renamed: 0 };
      })();
    }

    // Synchronous merge / replace into active project (keeps backwards-compatible sync return for text tests).
    const now = Date.now();
    const isReplace = options.mode === 'replace';
    const targetProjectId = state.workspace.id || WORKSPACE_RECORD_ID;
    const files = isReplace ? {} : { ...state.workspace.files };
    const order = isReplace ? [] : [...state.workspace.fileOrder];
    const nextAssets: Record<string, ProjectAssetMeta> = isReplace ? {} : { ...state.assets };

    let added = 0;
    let updated = 0;
    let skipped = 0;
    let renamed = 0;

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
          const uniquePath = uniqueProjectPath(
            { ...state.workspace, files, fileOrder: order },
            normalized,
            nextAssets,
          );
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

    const assetRecordsToWrite: ProjectAssetRecord[] = [];
    for (const asset of assetCandidates) {
      let normalized: string;
      try {
        normalized = normalizeProjectPath(asset.path);
      } catch {
        skipped += 1;
        continue;
      }
      if (byPath.has(normalized)) {
        skipped += 1;
        continue;
      }
      const existingAsset = Object.values(nextAssets).find((a) => a.path === normalized);
      if (existingAsset) {
        const decision = options.conflictDecisions?.[normalized] ?? options.conflict;
        if (decision === 'skip') {
          skipped += 1;
          continue;
        }
        if (decision === 'rename') {
          const uniquePath = uniqueProjectPath(
            { ...state.workspace, files, fileOrder: order },
            normalized,
            nextAssets,
          );
          const id = createId('asset');
          const rec: ProjectAssetRecord = {
            id,
            projectId: targetProjectId,
            name: projectBasename(uniquePath),
            path: uniquePath,
            category: asset.category,
            mimeType: asset.mimeType,
            byteSize: asset.byteSize,
            revision: 1,
            createdAt: now,
            updatedAt: now,
            blob: asset.blob,
          };
          nextAssets[id] = stripAssetBlob(rec);
          assetRecordsToWrite.push(rec);
          renamed += 1;
          added += 1;
          continue;
        }
        const rec: ProjectAssetRecord = {
          ...existingAsset,
          category: asset.category,
          mimeType: asset.mimeType,
          byteSize: asset.byteSize,
          revision: existingAsset.revision + 1,
          updatedAt: now,
          blob: asset.blob,
        };
        nextAssets[existingAsset.id] = stripAssetBlob(rec);
        assetRecordsToWrite.push(rec);
        runtimeAssetRegistry.invalidateAsset(targetProjectId, existingAsset.id);
        updated += 1;
        continue;
      }
      const id = createId('asset');
      const rec: ProjectAssetRecord = {
        id,
        projectId: targetProjectId,
        name: projectBasename(normalized),
        path: normalized,
        category: asset.category,
        mimeType: asset.mimeType,
        byteSize: asset.byteSize,
        revision: 1,
        createdAt: now,
        updatedAt: now,
        blob: asset.blob,
      };
      nextAssets[id] = stripAssetBlob(rec);
      assetRecordsToWrite.push(rec);
      added += 1;
    }

    if (byPath.size === 0 && Object.keys(nextAssets).length === 0 && !isReplace) {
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
      id: targetProjectId,
      files,
      fileOrder: order,
      activeFileId,
      entryFileId,
      activeWebsitePageId: entryFileId,
      updatedAt: now,
    });

    if (isReplace) {
      runtimeAssetRegistry.cleanupProject(targetProjectId);
      applyMemoryAssetMutations({
        projectId: targetProjectId,
        replaceAll: true,
        put: assetRecordsToWrite,
      });
      stagePendingAssetOps(targetProjectId, {
        replaceAll: true,
        put: assetRecordsToWrite,
      });
    } else if (assetRecordsToWrite.length > 0) {
      applyMemoryAssetMutations({
        projectId: targetProjectId,
        put: assetRecordsToWrite,
      });
      stagePendingAssetOps(targetProjectId, {
        put: assetRecordsToWrite,
      });
    }

    const activeProject =
      state.activeProject ?? createStarterProjectRecord(workspace, options.projectName || 'Saved Project');

    set({
      ...present(workspace, nextAssets),
      ...initialNavState(workspace),
      previewMode: 'website',
      activeProject: syncActiveProjectMeta(activeProject, workspace, nextAssets),
    });
    return { added, updated, skipped, renamed };
  },

  createNewProject: async ({ name, template }) => {
    const state = get();
    if (state.activeProject) {
      const saved = await flushPendingAutosave(state.activeProject.id);
      if (!saved && state.persistenceEnabled) {
        return {
          ok: false,
          error: state.saveError ?? 'Could not save the current project before switching.',
        };
      }
    }

    const now = Date.now();
    const projectId = createId('proj');
    const trimmedName = name.trim() || 'Untitled Project';
    const workspace =
      template === 'blank'
        ? createEmptyWorkspace(now, projectId)
        : createDefaultWorkspace(now, projectId);
    const project: ProjectRecord = {
      id: projectId,
      name: trimmedName,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: now,
      fileCount: workspace.fileOrder.length,
      assetCount: 0,
      estimatedByteSize: estimateWorkspaceSourceBytes(workspace),
      schemaVersion: CURRENT_SCHEMA_VERSION,
    };

    deletedProjectIds.delete(projectId);
    if (state.activeProject) {
      runtimeAssetRegistry.cleanupProject(state.activeProject.id);
    }

    try {
      const saved = await saveProject(project, workspace, [], { updateLastOpened: true });
      setActiveProjectIdPref(saved.id);
      const projects = await listProjects();
      set({
        activeProject: saved,
        projects,
        ...present(workspace, {}),
        ...initialNavState(workspace),
        previewMode: 'website',
        persistenceEnabled: true,
        saveStatus: 'saved',
        saveError: null,
        saveErrorKind: null,
        lastSavedAt: saved.updatedAt,
        saveConflict: null,
      });
      return { ok: true };
    } catch (error) {
      const message = describeStorageError(error);
      return { ok: false, error: message };
    }
  },

  openProject: async (projectId) => {
    const state = get();
    if (state.activeProject && state.activeProject.id === projectId) {
      return { ok: true };
    }
    if (state.activeProject) {
      const saved = await flushPendingAutosave(state.activeProject.id);
      if (!saved && state.persistenceEnabled) {
        return {
          ok: false,
          error: state.saveError ?? 'Could not save the current project before switching.',
        };
      }
    }

    const result = await loadProject(projectId);
    if (result.status !== 'found') {
      return {
        ok: false,
        error: result.status === 'empty' ? 'Project not found.' : result.message,
      };
    }

    if (state.activeProject) {
      runtimeAssetRegistry.cleanupProject(state.activeProject.id);
    }
    deletedProjectIds.delete(result.project.id);
    const assetsMap = assetsToMap(result.assets);
    const repaired = repairWorkspace(result.workspace);
    const projects = await listProjects();

    set({
      activeProject: result.project,
      projects,
      ...present(repaired, assetsMap),
      ...initialNavState(repaired),
      previewMode: 'website',
      persistenceEnabled: true,
      saveStatus: 'saved',
      saveError: null,
      saveErrorKind: null,
      lastSavedAt: result.project.updatedAt,
      saveConflict: null,
      storageSyncCounter: state.storageSyncCounter + 1,
    });
    return { ok: true };
  },

  renameProject: async (projectId, name) => {
    const updated = await renameProjectRecord(projectId, name);
    if (!updated) return false;
    const state = get();
    const projects = await listProjects();
    set({
      projects,
      activeProject:
        state.activeProject?.id === projectId
          ? { ...state.activeProject, name: updated.name, updatedAt: updated.updatedAt }
          : state.activeProject,
    });
    return true;
  },

  duplicateProject: async (projectId, name) => {
    const state = get();
    if (state.activeProject?.id === projectId) {
      await flushPendingAutosave(projectId);
    }
    const result = await duplicateProjectRecord(projectId, name);
    if (!result) return null;
    const projects = await listProjects();
    set({ projects });
    return result.project;
  },

  deleteProject: async (projectId) => {
    deletedProjectIds.add(projectId);
    pendingAssetOps.delete(projectId);
    cancelPendingAutosave(projectId);
    runtimeAssetRegistry.cleanupProject(projectId);
    await deleteProjectRecord(projectId);
    broadcastTabSync({ type: 'project-deleted', projectId });

    const state = get();
    const projects = await listProjects();
    if (state.activeProject?.id !== projectId) {
      set({ projects });
      return true;
    }

    // Active project was deleted: open next available saved project or show neutral empty state.
    if (projects.length > 0) {
      const next = projects[0];
      const loaded = await loadProject(next.id);
      if (loaded.status === 'found') {
        deletedProjectIds.delete(loaded.project.id);
        const assetsMap = assetsToMap(loaded.assets);
        const repaired = repairWorkspace(loaded.workspace);
        set({
          activeProject: loaded.project,
          projects: await listProjects(),
          ...present(repaired, assetsMap),
          ...initialNavState(repaired),
          previewMode: 'website',
          saveStatus: 'saved',
          saveError: null,
          saveErrorKind: null,
          lastSavedAt: loaded.project.updatedAt,
        });
        return true;
      }
    }

    const empty = createEmptyWorkspace(Date.now(), '');
    setActiveProjectIdPref(null);
    markInitializedProjectsPref();
    set({
      activeProject: null,
      projects,
      ...present(empty, {}),
      ...initialNavState(empty),
      previewMode: 'website',
      saveStatus: 'idle',
      saveError: null,
      saveErrorKind: null,
      lastSavedAt: null,
      saveConflict: null,
    });
    return true;
  },

  deleteAllProjects: async () => {
    const state = get();
    for (const p of state.projects) {
      deletedProjectIds.add(p.id);
    }
    if (state.activeProject) {
      deletedProjectIds.add(state.activeProject.id);
    }
    pendingAssetOps.clear();
    cancelPendingAutosave();
    runtimeAssetRegistry.disposeAll();
    await deleteAllProjectRecords();
    broadcastTabSync({ type: 'all-projects-deleted' });

    const empty = createEmptyWorkspace(Date.now(), '');
    set({
      activeProject: null,
      projects: [],
      ...present(empty, {}),
      ...initialNavState(empty),
      previewMode: 'website',
      saveStatus: 'idle',
      saveError: null,
      saveErrorKind: null,
      lastSavedAt: null,
      saveConflict: null,
    });
    return true;
  },

  setWorkspace: (workspace) => {
    const state = get();
    const repaired = repairWorkspace(cloneWorkspace(workspace));
    set({
      ...present(repaired, state.assets),
      ...initialNavState(repaired),
      previewMode: 'website',
      activeProject: syncActiveProjectMeta(state.activeProject, repaired, state.assets),
    });
  },

  resetWorkspace: async () => {
    const state = get();
    const projectId = state.activeProject?.id ?? state.workspace.id ?? WORKSPACE_RECORD_ID;
    deletedProjectIds.delete(projectId);
    runtimeAssetRegistry.cleanupProject(projectId);
    clearMemoryAssets(projectId);
    stagePendingAssetOps(projectId, { replaceAll: true, put: [] });
    const fresh = createDefaultWorkspace(Date.now(), projectId);
    const nextProject = state.activeProject
      ? syncActiveProjectMeta(state.activeProject, fresh, {})
      : createStarterProjectRecord(fresh);
    set({
      activeProject: nextProject,
      ...present(fresh, {}),
      ...initialNavState(fresh),
      previewMode: 'website',
      saveStatus: state.persistenceEnabled ? 'saving' : state.saveStatus,
      saveConflict: null,
    });
    await get().saveNow({ explicit: true, projectId, forceOverwrite: true });
  },

  dismissSaveConflict: () => {
    set({ saveConflict: null });
  },

  saveAsNewProject: async () => {
    const state = get();
    const now = Date.now();
    const newProjectId = createId('proj');
    const sourceName = state.activeProject?.name ?? state.saveConflict?.projectName ?? 'Recovered Project';
    const nextName = `${sourceName} (Copy)`;
    const cloned = cloneWorkspace(state.workspace);
    cloned.id = newProjectId;
    cloned.updatedAt = now;

    const oldProjectId = state.activeProject?.id;
    const assetRecords: ProjectAssetRecord[] = [];
    const nextAssets: Record<string, ProjectAssetMeta> = {};
    for (const meta of Object.values(state.assets)) {
      const blob = await getAssetBlob(meta.id);
      if (!blob) continue;
      const newAssetId = createId('asset');
      const rec: ProjectAssetRecord = {
        ...meta,
        id: newAssetId,
        projectId: newProjectId,
        revision: 1,
        createdAt: now,
        updatedAt: now,
        blob: blob.slice(0, blob.size, blob.type || meta.mimeType),
      };
      assetRecords.push(rec);
      nextAssets[newAssetId] = stripAssetBlob(rec);
    }

    const assetMetas = Object.values(nextAssets);
    const nextProject: ProjectRecord = {
      id: newProjectId,
      name: nextName,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: now,
      fileCount: cloned.fileOrder.length,
      assetCount: assetMetas.length,
      estimatedByteSize: estimateWorkspaceSourceBytes(cloned) + estimateAssetsBytes(assetMetas),
      schemaVersion: CURRENT_SCHEMA_VERSION,
    };

    try {
      const saved = await saveProject(nextProject, cloned, assetMetas, {
        updateLastOpened: true,
        requireExisting: false,
        assetMutations: assetRecords.length > 0 ? { put: assetRecords } : undefined,
      });
      if (oldProjectId && oldProjectId !== newProjectId) {
        runtimeAssetRegistry.cleanupProject(oldProjectId);
        clearMemoryAssets(oldProjectId);
        pendingAssetOps.delete(oldProjectId);
      }
      deletedProjectIds.delete(newProjectId);
      setActiveProjectIdPref(saved.id);
      const projects = await listProjects();
      set({
        activeProject: saved,
        projects,
        ...present(cloned, nextAssets),
        ...initialNavState(cloned),
        previewMode: 'website',
        persistenceEnabled: true,
        saveStatus: 'saved',
        saveError: null,
        saveErrorKind: null,
        lastSavedAt: saved.updatedAt,
        saveConflict: null,
      });
      return { ok: true };
    } catch (error) {
      return { ok: false, error: describeStorageError(error) };
    }
  },

  reloadActiveProjectFromStorage: async () => {
    const state = get();
    const targetId = state.activeProject?.id ?? state.saveConflict?.projectId;
    if (!targetId) return { ok: false, error: 'No active project to reload.' };
    cancelPendingAutosave(targetId);
    pendingAssetOps.delete(targetId);
    runtimeAssetRegistry.cleanupProject(targetId);
    clearMemoryAssets(targetId);
    const result = await loadProject(targetId);
    if (result.status !== 'found') {
      return {
        ok: false,
        error: result.status === 'empty' ? 'Project no longer exists in storage.' : result.message,
      };
    }
    deletedProjectIds.delete(result.project.id);
    const assetsMap = assetsToMap(result.assets);
    const repaired = repairWorkspace(result.workspace);
    const projects = await listProjects();
    set({
      activeProject: result.project,
      projects,
      ...present(repaired, assetsMap),
      ...initialNavState(repaired),
      previewMode: 'website',
      persistenceEnabled: true,
      saveStatus: 'saved',
      saveError: null,
      saveErrorKind: null,
      lastSavedAt: result.project.updatedAt,
      saveConflict: null,
      storageSyncCounter: state.storageSyncCounter + 1,
    });
    return { ok: true };
  },

  overwriteProjectConflict: async () => {
    const state = get();
    const targetId = state.activeProject?.id ?? state.workspace.id;
    if (!targetId) return false;
    deletedProjectIds.delete(targetId);
    return get().saveNow({ explicit: true, projectId: targetId, forceOverwrite: true });
  },

  saveNow: async (options) => {
    const initial = get();
    const targetProjectId = options?.projectId ?? initial.workspace.id;
    if (!targetProjectId || !initial.activeProject) return false;
    if (deletedProjectIds.has(targetProjectId)) return false;
    if (initial.workspace.id !== targetProjectId) return false;

    return enqueueProjectWrite(targetProjectId, async () => {
      const state = get();
      if (!state.activeProject) return false;
      if (deletedProjectIds.has(targetProjectId)) return false;
      if (state.workspace.id !== targetProjectId) return false;
      if (!options?.explicit && state.saveConflict && !options?.forceOverwrite) {
        return false;
      }
      if (!state.persistenceEnabled && !options?.explicit) {
        return false;
      }

      const token = (inFlightSaves.get(targetProjectId) ?? 0) + 1;
      inFlightSaves.set(targetProjectId, token);

      const workspaceSnapshot = cloneWorkspace(state.workspace);
      const projectSnapshot = { ...state.activeProject };
      const assetMetas = Object.values(state.assets);
      const expectedUpdatedAt = options?.forceOverwrite ? null : state.lastSavedAt;
      const requireExisting = !options?.forceOverwrite && state.lastSavedAt !== null;
      const pendingMutations = consumePendingAssetMutations(targetProjectId);

      set({ saveStatus: 'saving', saveError: null, saveErrorKind: null });

      try {
        const savedProject = await saveProject(projectSnapshot, workspaceSnapshot, assetMetas, {
          updateLastOpened: false,
          requireExisting,
          expectedUpdatedAt,
          forceOverwrite: options?.forceOverwrite,
          assetMutations: pendingMutations,
        });

        // Verify project was not deleted or switched while save was in flight.
        const latest = get();
        if (
          deletedProjectIds.has(targetProjectId) ||
          latest.workspace.id !== targetProjectId ||
          inFlightSaves.get(targetProjectId) !== token
        ) {
          return true;
        }

        pendingAssetOps.delete(targetProjectId);
        const projects = await listProjects();
        const postCheck = get();
        if (deletedProjectIds.has(targetProjectId) || postCheck.workspace.id !== targetProjectId) {
          return true;
        }

        set({
          activeProject: savedProject,
          projects,
          saveStatus: 'saved',
          lastSavedAt: savedProject.updatedAt,
          persistenceEnabled: true,
          saveError: null,
          saveErrorKind: null,
          saveConflict: null,
        });
        broadcastTabSync({
          type: 'project-saved',
          projectId: targetProjectId,
          updatedAt: savedProject.updatedAt,
        });
        return true;
      } catch (error) {
        const latest = get();
        if (deletedProjectIds.has(targetProjectId) || latest.workspace.id !== targetProjectId) {
          return false;
        }
        if (error instanceof ProjectStorageConflictError) {
          cancelPendingAutosave(targetProjectId);
          if (error.kind === 'deleted') {
            deletedProjectIds.add(targetProjectId);
            set({
              persistenceEnabled: false,
              saveStatus: 'error',
              saveError: error.message,
              saveErrorKind: null,
              saveConflict: {
                kind: 'deleted',
                projectId: targetProjectId,
                projectName: projectSnapshot.name,
                message: error.message,
              },
            });
          } else {
            set({
              saveStatus: 'error',
              saveError: error.message,
              saveErrorKind: null,
              saveConflict: {
                kind: 'stale',
                projectId: targetProjectId,
                projectName: projectSnapshot.name,
                message: error.message,
                remoteUpdatedAt: error.remoteUpdatedAt,
              },
            });
          }
          void get().refreshProjects();
          notify('warning', error.message);
          return false;
        }
        const kind = classifyStorageError(error);
        set({
          saveStatus: kind === 'security' || kind === 'unavailable' ? 'unavailable' : 'error',
          saveError: describeStorageError(error),
          saveErrorKind: kind,
        });
        return false;
      }
    });
  },
}));

export function selectOrderedFiles(state: WorkspaceState): ProjectFile[] {
  return orderedProjectFiles(state.workspace);
}
