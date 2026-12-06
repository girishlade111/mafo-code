import { getDatabase, isIndexedDbAvailable, WORKSPACE_ID, WORKSPACE_SCHEMA_VERSION } from './db';
import type { SourceFiles, WorkspaceRecord } from '@/types';

export type LoadWorkspaceResult =
  | { status: 'found'; sources: SourceFiles; updatedAt: number }
  | { status: 'empty' }
  | { status: 'unavailable'; message: string }
  | { status: 'invalid'; message: string };

function normalizeRecord(record: WorkspaceRecord | undefined): SourceFiles | null {
  if (!record) return null;
  if (record.schemaVersion !== WORKSPACE_SCHEMA_VERSION) return null;
  if (
    typeof record.html !== 'string' ||
    typeof record.css !== 'string' ||
    typeof record.js !== 'string'
  ) {
    return null;
  }
  return { html: record.html, css: record.css, js: record.js };
}

export async function loadWorkspace(): Promise<LoadWorkspaceResult> {
  if (!isIndexedDbAvailable()) {
    return { status: 'unavailable', message: 'IndexedDB is not available in this browser.' };
  }
  try {
    const record = await getDatabase().workspaces.get(WORKSPACE_ID);
    if (!record) return { status: 'empty' };
    if (record.schemaVersion > WORKSPACE_SCHEMA_VERSION) {
      return {
        status: 'invalid',
        message: 'Saved workspace uses a newer storage format than this application supports.',
      };
    }
    const sources = normalizeRecord(record);
    if (!sources) {
      return {
        status: 'invalid',
        message: 'Saved workspace data is incomplete or uses an unsupported format.',
      };
    }
    return {
      status: 'found',
      sources,
      updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : Date.now(),
    };
  } catch (error) {
    return {
      status: 'unavailable',
      message: error instanceof Error ? error.message : 'Unable to open local workspace storage.',
    };
  }
}

export async function saveWorkspace(sources: SourceFiles): Promise<number> {
  if (!isIndexedDbAvailable()) {
    throw new Error('IndexedDB is not available. Source code cannot be saved locally.');
  }
  const updatedAt = Date.now();
  const record: WorkspaceRecord = {
    id: WORKSPACE_ID,
    html: sources.html,
    css: sources.css,
    js: sources.js,
    updatedAt,
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
  };
  await getDatabase().workspaces.put(record);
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
