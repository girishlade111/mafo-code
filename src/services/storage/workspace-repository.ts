import type { ProjectFile, ProjectLanguage, ProjectWorkspace, WorkspaceRecord } from '@/types';
import {
  getDatabase,
  isIndexedDbAvailable,
  LEGACY_WORKSPACE_SCHEMA_VERSION,
  WORKSPACE_ID,
  WORKSPACE_SCHEMA_VERSION,
} from './db';
import {
  repairWorkspace,
  workspaceFromLegacy,
} from '@/services/project/virtual-filesystem';
import { normalizeProjectPath } from '@/services/project/project-paths';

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

function isProjectFile(value: unknown): value is ProjectFile {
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
    normalized.push({
      id: value.id,
      path,
      content: value.content,
      language: value.language,
      updatedAt: typeof value.updatedAt === 'number' ? value.updatedAt : Date.now(),
    });
  }
  return normalized;
}

function toWorkspace(record: WorkspaceRecord): ProjectWorkspace | null {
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
    files: fileMap,
    fileOrder,
    activeFileId: typeof record.activeFileId === 'string' ? record.activeFileId : fileOrder[0],
    entryFileId: typeof record.entryFileId === 'string' ? record.entryFileId : '',
  });
}

function migrateLegacy(record: WorkspaceRecord): ProjectWorkspace | null {
  if (
    typeof record.html !== 'string' ||
    typeof record.css !== 'string' ||
    typeof record.js !== 'string'
  ) {
    return null;
  }
  const updatedAt = typeof record.updatedAt === 'number' ? record.updatedAt : Date.now();
  return workspaceFromLegacy(record.html, record.css, record.js, updatedAt);
}

export function workspaceToRecord(workspace: ProjectWorkspace, updatedAt = Date.now()): WorkspaceRecord {
  const files = workspace.fileOrder
    .map((id) => workspace.files[id])
    .filter((file): file is ProjectFile => Boolean(file));
  return {
    id: WORKSPACE_ID,
    files: files.map((file) => ({ ...file })),
    fileOrder: [...workspace.fileOrder],
    activeFileId: workspace.activeFileId,
    entryFileId: workspace.entryFileId,
    updatedAt,
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
  };
}

export async function loadWorkspace(): Promise<LoadWorkspaceResult> {
  if (!isIndexedDbAvailable()) {
    return { status: 'unavailable', message: 'IndexedDB is not available in this browser.' };
  }
  try {
    const record = await getDatabase().workspaces.get(WORKSPACE_ID);
    if (!record) return { status: 'empty' };
    if (typeof record.schemaVersion === 'number' && record.schemaVersion > WORKSPACE_SCHEMA_VERSION) {
      return {
        status: 'invalid',
        message: 'Saved workspace uses a newer storage format than this application supports.',
      };
    }
    const updatedAt = typeof record.updatedAt === 'number' ? record.updatedAt : Date.now();

    if (record.schemaVersion !== WORKSPACE_SCHEMA_VERSION) {
      const legacy = record.schemaVersion === LEGACY_WORKSPACE_SCHEMA_VERSION
        ? migrateLegacy(record)
        : null;
      if (!legacy) {
        return {
          status: 'invalid',
          message: 'Saved workspace data is incomplete or uses an unsupported format.',
        };
      }
      // Persist the upgraded record so the migration runs only once.
      try {
        await getDatabase().workspaces.put(workspaceToRecord(legacy, updatedAt));
      } catch {
        // Keep the migrated workspace in memory even if the rewrite fails.
      }
      return { status: 'found', workspace: legacy, updatedAt, migrated: true };
    }

    const workspace = toWorkspace(record);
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
