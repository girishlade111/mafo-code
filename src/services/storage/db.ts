import Dexie, { type EntityTable } from 'dexie';
import type { ProjectAssetRecord, ProjectRecord, WorkspaceRecord } from '@/types';

export const DB_NAME = 'code-compiler';
export const WORKSPACE_ID = 'default';

/** v1 stored fixed html/css/js; v2 stored a single multi-file workspace; v3 adds multi-project & binary assets. */
export const LEGACY_WORKSPACE_SCHEMA_VERSION = 1;
export const V2_WORKSPACE_SCHEMA_VERSION = 2;
export const WORKSPACE_SCHEMA_VERSION = 3;

const utf8Encoder = new TextEncoder();

export function estimateWorkspaceRecordBytes(record: Partial<WorkspaceRecord>): number {
  if (!Array.isArray(record.files)) return 0;
  let total = 0;
  for (const file of record.files) {
    if (file && typeof file.content === 'string') {
      total += utf8Encoder.encode(file.content).length;
    }
  }
  return total;
}

export function inferLegacyProjectName(record: Partial<WorkspaceRecord>): string {
  const files = Array.isArray(record.files) ? record.files : [];
  if (files.length === 0) return 'Empty Workspace';
  if (
    files.length === 3 &&
    files.some((f) => f.path === 'index.html') &&
    files.some((f) => f.path === 'style.css') &&
    files.some((f) => f.path === 'script.js')
  ) {
    return 'Starter Project';
  }
  return 'Saved Project';
}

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
    schemaVersion: V2_WORKSPACE_SCHEMA_VERSION,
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

export function buildMigratedProjectRecord(
  record: Partial<WorkspaceRecord>,
  now = Date.now(),
): ProjectRecord {
  const id = typeof record.id === 'string' && record.id.length > 0 ? record.id : WORKSPACE_ID;
  const updatedAt = typeof record.updatedAt === 'number' ? record.updatedAt : now;
  const files = Array.isArray(record.files) ? record.files : [];
  const createdAt = files.reduce(
    (earliest, file) =>
      typeof file?.createdAt === 'number' && file.createdAt < earliest ? file.createdAt : earliest,
    updatedAt,
  );
  return {
    id,
    name: inferLegacyProjectName(record),
    createdAt,
    updatedAt,
    lastOpenedAt: updatedAt,
    fileCount: files.length,
    assetCount: 0,
    estimatedByteSize: estimateWorkspaceRecordBytes(record),
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
  };
}

export class CodeCompilerDatabase extends Dexie {
  projects!: EntityTable<ProjectRecord, 'id'>;
  workspaces!: EntityTable<WorkspaceRecord, 'id'>;
  assets!: EntityTable<ProjectAssetRecord, 'id'>;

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
          if (record.schemaVersion === V2_WORKSPACE_SCHEMA_VERSION && Array.isArray(record.files)) {
            return;
          }
          const upgraded = upgradeLegacyWorkspaceRecord(record);
          if (!upgraded) return;
          record.files = upgraded.files;
          record.fileOrder = upgraded.fileOrder;
          record.activeFileId = upgraded.activeFileId;
          record.entryFileId = upgraded.entryFileId;
          record.activeWebsitePageId = upgraded.activeWebsitePageId;
          record.schemaVersion = V2_WORKSPACE_SCHEMA_VERSION;
          record.updatedAt = upgraded.updatedAt;
          delete record.html;
          delete record.css;
          delete record.js;
        });
      });

    this.version(3)
      .stores({
        projects: 'id, name, updatedAt, lastOpenedAt',
        workspaces: 'id, updatedAt',
        assets: 'id, projectId, [projectId+path]',
      })
      .upgrade(async (tx) => {
        const workspacesTable = tx.table<WorkspaceRecord, string>('workspaces');
        const projectsTable = tx.table<ProjectRecord, string>('projects');
        const records = await workspacesTable.toArray();
        const now = Date.now();

        for (const record of records) {
          let working = record;
          if (!Array.isArray(working.files)) {
            const upgraded = upgradeLegacyWorkspaceRecord(working, now);
            if (!upgraded) continue;
            working = { ...upgraded, schemaVersion: WORKSPACE_SCHEMA_VERSION };
            await workspacesTable.put(working);
          } else if (working.schemaVersion !== WORKSPACE_SCHEMA_VERSION) {
            working = { ...working, schemaVersion: WORKSPACE_SCHEMA_VERSION };
            await workspacesTable.put(working);
          }

          const existingProject = await projectsTable.get(working.id);
          if (!existingProject) {
            await projectsTable.put(buildMigratedProjectRecord(working, now));
          }
        }
      });
    this.on('versionchange', () => {
      // Allow another tab to upgrade/open without hanging; getDatabase() reopens lazily on next call.
      this.close();
      if (database === this) database = null;
    });
  }
}

let database: CodeCompilerDatabase | null = null;

export function isIndexedDbAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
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
