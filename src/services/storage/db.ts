import Dexie, { type EntityTable } from 'dexie';
import type { WorkspaceRecord } from '@/types';

export const DB_NAME = 'code-compiler';
export const WORKSPACE_ID = 'default';
export const WORKSPACE_SCHEMA_VERSION = 1;

export class CodeCompilerDatabase extends Dexie {
  workspaces!: EntityTable<WorkspaceRecord, 'id'>;

  constructor() {
    super(DB_NAME);
    this.version(1).stores({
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
