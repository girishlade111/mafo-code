import Dexie, { type EntityTable } from 'dexie';
import type { WorkspaceRecord } from '@/types';

export const DB_NAME = 'code-compiler';
export const WORKSPACE_ID = 'default';

/** v1 stored the fixed html/css/js sources; v2 stores a multi-file workspace. */
export const LEGACY_WORKSPACE_SCHEMA_VERSION = 1;
export const WORKSPACE_SCHEMA_VERSION = 2;

export class CodeCompilerDatabase extends Dexie {
  workspaces!: EntityTable<WorkspaceRecord, 'id'>;

  constructor() {
    super(DB_NAME);
    // The object store layout is unchanged between v1 and v2; only the record
    // shape grows. Keeping the same schema avoids destructive upgrade paths.
    this.version(1).stores({
      workspaces: 'id, updatedAt',
    });
    this.version(2).stores({
      workspaces: 'id, updatedAt',
    });
  }
}

let database: CodeCompilerDatabase | null = null;

export function isIndexedDbAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined';
  } catch {
    return false;
  }
}

export function getDatabase(): CodeCompilerDatabase {
  if (!isIndexedDbAvailable()) {
    throw new Error('IndexedDB is not available in this browser context.');
  }
  if (!database) {
    database = new CodeCompilerDatabase();
  }
  return database;
}
