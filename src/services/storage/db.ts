import Dexie, { type EntityTable } from 'dexie';
import type { WorkspaceRecord } from '@/types';

export const DB_NAME = 'code-compiler';
export const WORKSPACE_ID = 'default';

/** v1 stored the fixed html/css/js sources; v2 stores a multi-file workspace. */
export const LEGACY_WORKSPACE_SCHEMA_VERSION = 1;
export const WORKSPACE_SCHEMA_VERSION = 2;

export function upgradeLegacyWorkspaceRecord(
  record: Partial<WorkspaceRecord>,
  now = Date.now(),
): WorkspaceRecord | null {
  if (
    typeof record.html !== 'string' ||
    typeof record.css !== 'string' ||
    typeof record.js !== 'string'
  ) {
    return null;
  }
  const updatedAt = typeof record.updatedAt === 'number' ? record.updatedAt : now;
  const id = typeof record.id === 'string' && record.id.length > 0 ? record.id : WORKSPACE_ID;
  return {
    id,
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
    updatedAt,
    fileOrder: ['html', 'css', 'js'],
    activeFileId: 'html',
    entryFileId: 'html',
    activeWebsitePageId: 'html',
    files: [
      {
        id: 'html',
        name: 'index.html',
        path: 'index.html',
        language: 'html',
        content: record.html,
        revision: 1,
        createdAt: updatedAt,
        updatedAt,
      },
      {
        id: 'css',
        name: 'style.css',
        path: 'style.css',
        language: 'css',
        content: record.css,
        revision: 1,
        createdAt: updatedAt,
        updatedAt,
      },
      {
        id: 'js',
        name: 'script.js',
        path: 'script.js',
        language: 'javascript',
        content: record.js,
        revision: 1,
        createdAt: updatedAt,
        updatedAt,
      },
    ],
  };
}

export class CodeCompilerDatabase extends Dexie {
  workspaces!: EntityTable<WorkspaceRecord, 'id'>;

  constructor() {
    super(DB_NAME);
    this.version(1).stores({
      workspaces: 'id, updatedAt',
    });
    this.version(2)
      .stores({
        workspaces: 'id, updatedAt',
      })
      .upgrade(async (tx) => {
        const table = tx.table<WorkspaceRecord, string>('workspaces');
        await table.toCollection().modify((record) => {
          if (record.schemaVersion === WORKSPACE_SCHEMA_VERSION && Array.isArray(record.files)) {
            return;
          }
          const upgraded = upgradeLegacyWorkspaceRecord(record);
          if (!upgraded) return;
          record.files = upgraded.files;
          record.fileOrder = upgraded.fileOrder;
          record.activeFileId = upgraded.activeFileId;
          record.entryFileId = upgraded.entryFileId;
          record.activeWebsitePageId = upgraded.activeWebsitePageId;
          record.schemaVersion = WORKSPACE_SCHEMA_VERSION;
          record.updatedAt = upgraded.updatedAt;
          delete record.html;
          delete record.css;
          delete record.js;
        });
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

export function resetDatabaseInstance(): void {
  if (database) {
    database.close();
    database = null;
  }
}
