import type {
  ProjectAssetMeta,
  ProjectAssetRecord,
  ProjectFile,
  ProjectLanguage,
  ProjectRecord,
  ProjectWorkspace,
  StorageErrorKind,
  WorkspaceRecord,
} from '@/types';
import {
  buildMigratedProjectRecord,
  getDatabase,
  isIndexedDbAvailable,
  LEGACY_WORKSPACE_SCHEMA_VERSION,
  V2_WORKSPACE_SCHEMA_VERSION,
  WORKSPACE_ID,
  WORKSPACE_SCHEMA_VERSION,
} from './db';
import {
  applyMemoryAssetMutations,
  buildDuplicatedProjectAssetRecords,
  clearMemoryAssets,
  listProjectAssetMetas,
  stripAssetBlob,
} from './asset-repository';
import {
  cloneWorkspace,
  createEmptyWorkspace,
  estimateAssetsBytes,
  estimateWorkspaceSourceBytes,
  repairWorkspace,
  workspaceFromLegacy,
} from '@/services/project/virtual-filesystem';
import { normalizeProjectPath, projectBasename } from '@/services/project/project-paths';
import { safeStorage } from '@/features/settings/preferences';
import { createId } from '@/utils/id';

const ACTIVE_PROJECT_KEY = 'code-compiler:active-project:v1';
const INITIALIZED_PROJECTS_KEY = 'code-compiler:projects-initialized:v1';

export type ProjectConflictKind = 'deleted' | 'stale';

export class ProjectStorageConflictError extends Error {
  readonly kind: ProjectConflictKind;
  readonly remoteUpdatedAt?: number;

  constructor(kind: ProjectConflictKind, message: string, remoteUpdatedAt?: number) {
    super(message);
    this.name = 'ProjectStorageConflictError';
    this.kind = kind;
    this.remoteUpdatedAt = remoteUpdatedAt;
  }
}

export type LoadWorkspaceResult =
  | { status: 'found'; workspace: ProjectWorkspace; updatedAt: number; migrated: boolean }
  | { status: 'empty' }
  | { status: 'unavailable'; message: string; errorKind?: StorageErrorKind }
  | { status: 'invalid'; message: string; errorKind?: StorageErrorKind };

export type LoadProjectResult =
  | {
      status: 'found';
      project: ProjectRecord;
      workspace: ProjectWorkspace;
      assets: ProjectAssetMeta[];
      migrated: boolean;
    }
  | { status: 'empty' }
  | { status: 'unavailable'; message: string; errorKind: StorageErrorKind }
  | { status: 'invalid'; message: string; errorKind: StorageErrorKind };

const LANGUAGES: ReadonlySet<ProjectLanguage> = new Set<ProjectLanguage>([
  'html',
  'css',
  'javascript',
  'jsx',
  'typescript',
  'tsx',
  'json',
  'markdown',
]);

export function getActiveProjectIdPref(): string | null {
  try {
    const value = safeStorage?.getItem(ACTIVE_PROJECT_KEY);
    return value && value.length > 0 ? value : null;
  } catch {
    return null;
  }
}

export function setActiveProjectIdPref(projectId: string | null): void {
  try {
    if (!safeStorage) return;
    if (projectId) safeStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
    else safeStorage.removeItem(ACTIVE_PROJECT_KEY);
  } catch {
    // Preference storage is best-effort.
  }
}

export function hasInitializedProjectsPref(): boolean {
  try {
    return safeStorage?.getItem(INITIALIZED_PROJECTS_KEY) === '1';
  } catch {
    return false;
  }
}

export function markInitializedProjectsPref(): void {
  try {
    safeStorage?.setItem(INITIALIZED_PROJECTS_KEY, '1');
  } catch {
    // Ignore storage errors.
  }
}

function readPreferredActiveFile(): string | null {
  try {
    const raw = safeStorage?.getItem('code-compiler:preferences:v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { state?: { activeFile?: unknown } };
    const active = parsed?.state?.activeFile;
    return typeof active === 'string' && active.length > 0 ? active : null;
  } catch {
    return null;
  }
}

function isProjectFile(value: unknown): value is Partial<ProjectFile> &
  Pick<ProjectFile, 'id' | 'path' | 'content' | 'language'> {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ProjectFile>;
  if (typeof candidate.id !== 'string' || candidate.id.length === 0) return false;
  if (typeof candidate.path !== 'string') return false;
  if (typeof candidate.content !== 'string') return false;
  if (typeof candidate.language !== 'string') return false;
  if (!LANGUAGES.has(candidate.language as ProjectLanguage)) return false;
  return true;
}

function normalizeWorkspaceFiles(files: unknown): ProjectFile[] {
  if (!Array.isArray(files)) return [];
  const seenIds = new Set<string>();
  const seenPaths = new Set<string>();
  const normalized: ProjectFile[] = [];
  const now = Date.now();
  for (const value of files) {
    if (!isProjectFile(value)) continue;
    if (seenIds.has(value.id)) continue;
    let path: string;
    try {
      path = normalizeProjectPath(value.path);
    } catch {
      continue;
    }
    if (seenPaths.has(path)) continue;
    seenIds.add(value.id);
    seenPaths.add(path);
    const updatedAt = typeof value.updatedAt === 'number' ? value.updatedAt : now;
    normalized.push({
      id: value.id,
      name: typeof value.name === 'string' && value.name.length > 0 ? value.name : projectBasename(path),
      path,
      content: value.content,
      language: value.language,
      revision: typeof value.revision === 'number' && value.revision > 0 ? value.revision : 1,
      createdAt: typeof value.createdAt === 'number' ? value.createdAt : updatedAt,
      updatedAt,
    });
  }
  return normalized;
}

export function recordToWorkspace(record: WorkspaceRecord): ProjectWorkspace | null {
  if (!Array.isArray(record.files)) return null;
  const updatedAt = typeof record.updatedAt === 'number' ? record.updatedAt : Date.now();
  const id = record.id || WORKSPACE_ID;
  if (record.files.length === 0) {
    return createEmptyWorkspace(updatedAt, id);
  }
  const files = normalizeWorkspaceFiles(record.files);
  if (files.length === 0) return null;
  const fileMap: Record<string, ProjectFile> = {};
  for (const file of files) fileMap[file.id] = file;
  const order = Array.isArray(record.fileOrder)
    ? record.fileOrder.filter((fileId) => typeof fileId === 'string' && fileMap[fileId])
    : [];
  const fileOrder = order.length > 0 ? order : files.map((file) => file.id);
  for (const file of files) {
    if (!fileOrder.includes(file.id)) fileOrder.push(file.id);
  }
  return repairWorkspace({
    id,
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
    files: fileMap,
    fileOrder,
    activeFileId: typeof record.activeFileId === 'string' ? record.activeFileId : fileOrder[0],
    entryFileId: typeof record.entryFileId === 'string' ? record.entryFileId : null,
    activeWebsitePageId:
      typeof record.activeWebsitePageId === 'string' ? record.activeWebsitePageId : null,
    updatedAt,
  });
}

export function migrateLegacyRecord(record: Partial<WorkspaceRecord>): ProjectWorkspace | null {
  if (
    typeof record.html !== 'string' ||
    typeof record.css !== 'string' ||
    typeof record.js !== 'string'
  ) {
    return null;
  }
  const updatedAt = typeof record.updatedAt === 'number' ? record.updatedAt : Date.now();
  return workspaceFromLegacy(
    record.html,
    record.css,
    record.js,
    updatedAt,
    readPreferredActiveFile(),
    record.id || WORKSPACE_ID,
  );
}

export function workspaceToRecord(workspace: ProjectWorkspace, updatedAt = Date.now()): WorkspaceRecord {
  const files = workspace.fileOrder
    .map((id) => workspace.files[id])
    .filter((file): file is ProjectFile => Boolean(file));
  return {
    id: workspace.id || WORKSPACE_ID,
    files: files.map((file) => ({ ...file })),
    fileOrder: [...workspace.fileOrder],
    activeFileId: workspace.activeFileId,
    entryFileId: workspace.entryFileId,
    activeWebsitePageId: workspace.activeWebsitePageId,
    updatedAt,
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
  };
}

export function classifyStorageError(error: unknown): StorageErrorKind {
  if (!error || typeof error !== 'object') return 'unknown';
  const name = (error as { name?: string }).name ?? '';
  const message = (error as { message?: string }).message ?? '';

  if (name === 'QuotaExceededError' || /quota/i.test(message)) {
    return 'quota';
  }
  if (
    name === 'SecurityError' ||
    /access to the Indexed Database API is denied|security/i.test(message)
  ) {
    return 'security';
  }
  if (name === 'VersionError' || /version|migration|upgrade/i.test(message)) {
    return 'version';
  }
  if (
    name === 'InvalidStateError' ||
    /not available|unavailable|closing|closed/i.test(message)
  ) {
    return 'unavailable';
  }
  return 'unknown';
}

export function describeStorageError(error: unknown): string {
  const kind = classifyStorageError(error);
  switch (kind) {
    case 'quota':
      return 'Browser storage quota is full. Free space in Manage Projects or export a ZIP backup.';
    case 'security':
      return 'IndexedDB access was denied by browser security or sandbox restrictions.';
    case 'version':
      return 'Database schema version mismatch. Export your current project as a ZIP backup.';
    case 'unavailable':
      return 'Local storage is unavailable in this browser context.';
    default:
      if (error instanceof Error && error.message) return error.message;
      return 'An unknown storage error occurred.';
  }
}

export async function loadWorkspace(projectId = WORKSPACE_ID): Promise<LoadWorkspaceResult> {
  if (!isIndexedDbAvailable()) {
    return {
      status: 'unavailable',
      message: 'IndexedDB is not available in this browser.',
      errorKind: 'unavailable',
    };
  }
  try {
    const db = getDatabase();
    const record = await db.workspaces.get(projectId);
    if (!record) return { status: 'empty' };
    if (typeof record.schemaVersion === 'number' && record.schemaVersion > WORKSPACE_SCHEMA_VERSION) {
      return {
        status: 'invalid',
        message: 'Saved workspace uses a newer storage format than this application supports.',
        errorKind: 'version',
      };
    }
    const updatedAt = typeof record.updatedAt === 'number' ? record.updatedAt : Date.now();

    if (
      record.schemaVersion === LEGACY_WORKSPACE_SCHEMA_VERSION ||
      (record.schemaVersion === undefined && typeof record.html === 'string')
    ) {
      const legacy = migrateLegacyRecord(record);
      if (!legacy) {
        return {
          status: 'invalid',
          message: 'Saved workspace data is incomplete or uses an unsupported format.',
          errorKind: 'version',
        };
      }
      try {
        await db.workspaces.put(workspaceToRecord(legacy, updatedAt));
      } catch {
        // Keep the migrated workspace in memory even if rewrite fails.
      }
      return { status: 'found', workspace: legacy, updatedAt, migrated: true };
    }

    const workspace = recordToWorkspace(record);
    if (!workspace) {
      return {
        status: 'invalid',
        message: 'Saved workspace data is incomplete or uses an unsupported format.',
        errorKind: 'version',
      };
    }
    return {
      status: 'found',
      workspace,
      updatedAt,
      migrated: record.schemaVersion === V2_WORKSPACE_SCHEMA_VERSION,
    };
  } catch (error) {
    return {
      status: 'unavailable',
      message: describeStorageError(error),
      errorKind: classifyStorageError(error),
    };
  }
}

export async function saveWorkspace(workspace: ProjectWorkspace): Promise<number> {
  if (!isIndexedDbAvailable()) {
    throw new Error('IndexedDB is not available. Source code cannot be saved locally.');
  }
  const updatedAt = Date.now();
  await getDatabase().workspaces.put(workspaceToRecord(workspace, updatedAt));
  return updatedAt;
}

export async function listProjects(): Promise<ProjectRecord[]> {
  if (!isIndexedDbAvailable()) return [];
  const db = getDatabase();
  return db.transaction('rw', db.projects, db.workspaces, async () => {
    const projects = await db.projects.toArray();
    const workspaces = await db.workspaces.toArray();

    // Repair any orphaned workspace records that do not yet have a ProjectRecord.
    const byId = new Map<string, ProjectRecord>(projects.map((p) => [p.id, p]));
    const missing: ProjectRecord[] = [];
    for (const ws of workspaces) {
      if (!byId.has(ws.id)) {
        const rec = buildMigratedProjectRecord(ws);
        byId.set(rec.id, rec);
        missing.push(rec);
      }
    }
    if (missing.length > 0) {
      await db.projects.bulkPut(missing);
    }
    return [...byId.values()].sort((a, b) => b.lastOpenedAt - a.lastOpenedAt);
  });
}

export async function loadInitialProject(): Promise<LoadProjectResult> {
  if (!isIndexedDbAvailable()) {
    return {
      status: 'unavailable',
      message: 'IndexedDB is not available in this browser.',
      errorKind: 'unavailable',
    };
  }
  try {
    const projects = await listProjects();
    if (projects.length === 0) {
      return { status: 'empty' };
    }
    const preferredId = getActiveProjectIdPref();
    const target =
      (preferredId ? projects.find((p) => p.id === preferredId) : undefined) ?? projects[0];
    return await loadProject(target.id);
  } catch (error) {
    return {
      status: 'unavailable',
      message: describeStorageError(error),
      errorKind: classifyStorageError(error),
    };
  }
}

export async function loadProject(projectId: string): Promise<LoadProjectResult> {
  if (!isIndexedDbAvailable()) {
    return {
      status: 'unavailable',
      message: 'IndexedDB is not available in this browser.',
      errorKind: 'unavailable',
    };
  }
  try {
    const db = getDatabase();
    const wsResult = await loadWorkspace(projectId);
    if (wsResult.status === 'empty') return { status: 'empty' };
    if (wsResult.status === 'invalid') {
      return {
        status: 'invalid',
        message: wsResult.message,
        errorKind: wsResult.errorKind ?? 'version',
      };
    }
    if (wsResult.status === 'unavailable') {
      return {
        status: 'unavailable',
        message: wsResult.message,
        errorKind: wsResult.errorKind ?? 'unavailable',
      };
    }

    const assets = await listProjectAssetMetas(projectId);
    const now = Date.now();
    const project = await db.transaction('rw', db.projects, db.workspaces, async () => {
      const wsExists = await db.workspaces.get(projectId);
      if (!wsExists) return null;
      const existing = await db.projects.get(projectId);
      const next: ProjectRecord = !existing
        ? {
            ...buildMigratedProjectRecord(workspaceToRecord(wsResult.workspace, wsResult.updatedAt), now),
            assetCount: assets.length,
            estimatedByteSize:
              estimateWorkspaceSourceBytes(wsResult.workspace) + estimateAssetsBytes(assets),
          }
        : {
            ...existing,
            lastOpenedAt: now,
            fileCount: wsResult.workspace.fileOrder.length,
            assetCount: assets.length,
            estimatedByteSize:
              estimateWorkspaceSourceBytes(wsResult.workspace) + estimateAssetsBytes(assets),
          };
      await db.projects.put(next);
      return next;
    });
    if (!project) return { status: 'empty' };
    setActiveProjectIdPref(project.id);
    markInitializedProjectsPref();

    return {
      status: 'found',
      project,
      workspace: wsResult.workspace,
      assets,
      migrated: wsResult.migrated,
    };
  } catch (error) {
    return {
      status: 'unavailable',
      message: describeStorageError(error),
      errorKind: classifyStorageError(error),
    };
  }
}

export interface ProjectAssetMutations {
  put?: ProjectAssetRecord[];
  deleteIds?: string[];
  replaceAll?: boolean;
  expectedAssetRevisions?: Record<string, number>;
}

export interface SaveProjectOptions {
  updateLastOpened?: boolean;
  requireExisting?: boolean;
  expectedUpdatedAt?: number | null;
  forceOverwrite?: boolean;
  assetMutations?: ProjectAssetMutations;
}

export async function saveProject(
  project: ProjectRecord,
  workspace: ProjectWorkspace,
  assets: ProjectAssetMeta[],
  options?: SaveProjectOptions,
): Promise<ProjectRecord> {
  if (!isIndexedDbAvailable()) {
    throw new Error('IndexedDB is not available. Source code cannot be saved locally.');
  }
  const db = getDatabase();
  const assetMutations = options?.assetMutations;
  const savedProject = await db.transaction('rw', db.projects, db.workspaces, db.assets, async () => {
    const existingProject = await db.projects.get(workspace.id);
    const existingWorkspace = await db.workspaces.get(workspace.id);

    if (options?.requireExisting && (!existingProject || !existingWorkspace)) {
      throw new ProjectStorageConflictError(
        'deleted',
        'This project was deleted in another browser tab. Export a ZIP or save as a new project to keep your edits.',
      );
    }

    if (
      !options?.forceOverwrite &&
      options?.expectedUpdatedAt != null &&
      existingProject &&
      existingProject.updatedAt > options.expectedUpdatedAt
    ) {
      throw new ProjectStorageConflictError(
        'stale',
        'This project was modified in another browser tab since it was loaded or last saved here. Local edits were preserved.',
        existingProject.updatedAt,
      );
    }

    if (!options?.forceOverwrite && assetMutations?.expectedAssetRevisions) {
      for (const [assetId, expectedRevision] of Object.entries(
        assetMutations.expectedAssetRevisions,
      )) {
        const storedAsset = await db.assets.get(assetId);
        if (
          !storedAsset ||
          storedAsset.projectId !== workspace.id ||
          storedAsset.revision !== expectedRevision
        ) {
          throw new ProjectStorageConflictError(
            'stale',
            'A project asset was modified or deleted in another browser tab. Local edits were preserved.',
            existingProject?.updatedAt,
          );
        }
      }
    }

    if (assetMutations) {
      if (assetMutations.replaceAll) {
        await db.assets.where('projectId').equals(workspace.id).delete();
      } else if (assetMutations.deleteIds && assetMutations.deleteIds.length > 0) {
        for (const deleteId of assetMutations.deleteIds) {
          const storedAsset = await db.assets.get(deleteId);
          if (storedAsset && storedAsset.projectId === workspace.id) {
            await db.assets.delete(deleteId);
          }
        }
      }
      if (assetMutations.put && assetMutations.put.length > 0) {
        await db.assets.bulkPut(assetMutations.put);
      }
    }

    const now = Math.max(Date.now(), (existingProject?.updatedAt ?? 0) + 1);
    const nextProject: ProjectRecord = {
      ...project,
      id: workspace.id,
      updatedAt: now,
      lastOpenedAt: options?.updateLastOpened ? now : project.lastOpenedAt || now,
      fileCount: workspace.fileOrder.length,
      assetCount: assets.length,
      estimatedByteSize: estimateWorkspaceSourceBytes(workspace) + estimateAssetsBytes(assets),
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
    };
    const record = workspaceToRecord(workspace, now);
    await db.workspaces.put(record);
    await db.projects.put(nextProject);
    return nextProject;
  });

  if (assetMutations) {
    applyMemoryAssetMutations({
      projectId: workspace.id,
      put: assetMutations.put,
      deleteIds: assetMutations.deleteIds,
      replaceAll: assetMutations.replaceAll,
    });
  }
  markInitializedProjectsPref();
  return savedProject;
}

export async function renameProjectRecord(projectId: string, name: string): Promise<ProjectRecord | null> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('A project name is required.');
  if (!isIndexedDbAvailable()) return null;
  const db = getDatabase();
  return db.transaction('rw', db.projects, async () => {
    const existing = await db.projects.get(projectId);
    if (!existing) return null;
    const updated: ProjectRecord = {
      ...existing,
      name: trimmed,
      updatedAt: Math.max(Date.now(), existing.updatedAt + 1),
    };
    await db.projects.put(updated);
    return updated;
  });
}

export async function duplicateProjectRecord(
  sourceProjectId: string,
  newName: string,
): Promise<{ project: ProjectRecord; workspace: ProjectWorkspace; assets: ProjectAssetMeta[] } | null> {
  if (!isIndexedDbAvailable()) {
    throw new Error('IndexedDB is not available.');
  }
  const db = getDatabase();
  const sourceWs = await db.workspaces.get(sourceProjectId);
  const sourceMeta = await db.projects.get(sourceProjectId);
  if (!sourceWs) return null;
  const parsedWs = recordToWorkspace(sourceWs);
  if (!parsedWs) return null;

  const now = Date.now();
  const newProjectId = createId('proj');
  const cloned = cloneWorkspace(parsedWs);
  cloned.id = newProjectId;
  cloned.updatedAt = now;

  const copiedRecords = await buildDuplicatedProjectAssetRecords(sourceProjectId, newProjectId, now);
  const copiedAssets = copiedRecords.map(stripAssetBlob);
  const newProject: ProjectRecord = {
    id: newProjectId,
    name: newName.trim() || `${sourceMeta?.name ?? 'Project'} Copy`,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
    fileCount: cloned.fileOrder.length,
    assetCount: copiedAssets.length,
    estimatedByteSize:
      estimateWorkspaceSourceBytes(cloned) + estimateAssetsBytes(copiedAssets),
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
  };

  await db.transaction('rw', db.projects, db.workspaces, db.assets, async () => {
    if (copiedRecords.length > 0) {
      await db.assets.bulkPut(copiedRecords);
    }
    await db.workspaces.put(workspaceToRecord(cloned, now));
    await db.projects.put(newProject);
  });
  applyMemoryAssetMutations({
    projectId: newProjectId,
    put: copiedRecords,
  });

  return { project: newProject, workspace: cloned, assets: copiedAssets };
}

export async function deleteProjectRecord(projectId: string): Promise<void> {
  clearMemoryAssets(projectId);
  if (!isIndexedDbAvailable()) return;
  const db = getDatabase();
  await db.transaction('rw', db.projects, db.workspaces, db.assets, async () => {
    await db.assets.where('projectId').equals(projectId).delete();
    await db.workspaces.delete(projectId);
    await db.projects.delete(projectId);
  });
  if (getActiveProjectIdPref() === projectId) {
    setActiveProjectIdPref(null);
  }
}

export async function deleteAllProjectRecords(): Promise<void> {
  clearMemoryAssets();
  if (isIndexedDbAvailable()) {
    const db = getDatabase();
    await db.transaction('rw', db.projects, db.workspaces, db.assets, async () => {
      await db.assets.clear();
      await db.workspaces.clear();
      await db.projects.clear();
    });
  }
  setActiveProjectIdPref(null);
  markInitializedProjectsPref();
}
