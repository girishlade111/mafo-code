import type { ProjectFile, ProjectLanguage, ProjectWorkspace, WorkspaceRecord } from '@/types';
import {
  getDatabase,
  isIndexedDbAvailable,
  LEGACY_WORKSPACE_SCHEMA_VERSION,
  WORKSPACE_ID,
  WORKSPACE_SCHEMA_VERSION,
} from './db';
import {
  createEmptyWorkspace,
  repairWorkspace,
  workspaceFromLegacy,
} from '@/services/project/virtual-filesystem';
import { normalizeProjectPath, projectBasename } from '@/services/project/project-paths';
import { safeStorage } from '@/features/settings/preferences';

export type LoadWorkspaceResult =
  | { status: 'found'; workspace: ProjectWorkspace; updatedAt: number; migrated: boolean }
  | { status: 'empty' }
  | { status: 'unavailable'; message: string }
  | { status: 'invalid'; message: string };

const LANGUAGES: ReadonlySet<ProjectLanguage> = new Set<ProjectLanguage>([
  'html',
  'css',
  'javascript',
  'json',
  'markdown',
]);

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
  if (record.files.length === 0) {
    return createEmptyWorkspace(updatedAt);
  }
  const files = normalizeWorkspaceFiles(record.files);
  if (files.length === 0) return null;
  const fileMap: Record<string, ProjectFile> = {};
  for (const file of files) fileMap[file.id] = file;
  const order = Array.isArray(record.fileOrder)
    ? record.fileOrder.filter((id) => typeof id === 'string' && fileMap[id])
    : [];
  const fileOrder = order.length > 0 ? order : files.map((file) => file.id);
  for (const file of files) {
    if (!fileOrder.includes(file.id)) fileOrder.push(file.id);
  }
  return repairWorkspace({
    id: record.id || WORKSPACE_ID,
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

export async function loadWorkspace(): Promise<LoadWorkspaceResult> {
  if (!isIndexedDbAvailable()) {
    return { status: 'unavailable', message: 'IndexedDB is not available in this browser.' };
  }
  try {
    const db = getDatabase();
    const record = await db.workspaces.get(WORKSPACE_ID);
    if (!record) return { status: 'empty' };
    if (typeof record.schemaVersion === 'number' && record.schemaVersion > WORKSPACE_SCHEMA_VERSION) {
      return {
        status: 'invalid',
        message: 'Saved workspace uses a newer storage format than this application supports.',
      };
    }
    const updatedAt = typeof record.updatedAt === 'number' ? record.updatedAt : Date.now();

    if (record.schemaVersion !== WORKSPACE_SCHEMA_VERSION) {
      const canMigrateLegacy =
        record.schemaVersion === LEGACY_WORKSPACE_SCHEMA_VERSION ||
        (record.schemaVersion === undefined && typeof record.html === 'string');
      const legacy = canMigrateLegacy ? migrateLegacyRecord(record) : null;
      if (!legacy) {
        return {
          status: 'invalid',
          message: 'Saved workspace data is incomplete or uses an unsupported format.',
        };
      }
      try {
        await db.workspaces.put(workspaceToRecord(legacy, updatedAt));
      } catch {
        // Keep the migrated workspace in memory even if the rewrite fails.
      }
      return { status: 'found', workspace: legacy, updatedAt, migrated: true };
    }

    const workspace = recordToWorkspace(record);
    if (!workspace) {
      return {
        status: 'invalid',
        message: 'Saved workspace data is incomplete or uses an unsupported format.',
      };
    }
    return { status: 'found', workspace, updatedAt, migrated: false };
  } catch (error) {
    return {
      status: 'unavailable',
      message: error instanceof Error ? error.message : 'Unable to open local workspace storage.',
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

export function describeStorageError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'QuotaExceededError') {
      return 'Local storage quota is exhausted. Export your project as a backup.';
    }
    if (error.name === 'InvalidStateError') {
      return 'Local storage is unavailable in this browser context.';
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return 'An unknown storage error occurred.';
}
