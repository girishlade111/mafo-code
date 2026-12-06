import type { ProjectAssetMeta, ProjectAssetRecord } from '@/types';
import { createId } from '@/utils/id';
import { getDatabase, isIndexedDbAvailable } from './db';

const memoryAssets = new Map<string, ProjectAssetRecord>();

export function stripAssetBlob(record: ProjectAssetRecord): ProjectAssetMeta {
  return {
    id: record.id,
    projectId: record.projectId,
    name: record.name,
    path: record.path,
    category: record.category,
    mimeType: record.mimeType,
    byteSize: record.byteSize,
    revision: record.revision,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function cacheMemoryAsset(record: ProjectAssetRecord): void {
  memoryAssets.set(record.id, record);
}

export function clearMemoryAssets(projectId?: string): void {
  if (!projectId) {
    memoryAssets.clear();
    return;
  }
  for (const [id, record] of memoryAssets) {
    if (record.projectId === projectId) {
      memoryAssets.delete(id);
    }
  }
}

export async function listProjectAssetMetas(projectId: string): Promise<ProjectAssetMeta[]> {
  const byId = new Map<string, ProjectAssetMeta>();

  for (const record of memoryAssets.values()) {
    if (record.projectId === projectId) {
      byId.set(record.id, stripAssetBlob(record));
    }
  }

  if (isIndexedDbAvailable()) {
    try {
      const records = await getDatabase().assets.where('projectId').equals(projectId).toArray();
      for (const record of records) {
        byId.set(record.id, stripAssetBlob(record));
      }
    } catch {
      // Fall back to in-memory assets when IndexedDB read is unavailable.
    }
  }

  return [...byId.values()].sort((a, b) => a.path.localeCompare(b.path));
}

export async function getAssetBlob(assetId: string): Promise<Blob | null> {
  const cached = memoryAssets.get(assetId);
  if (cached) return cached.blob;

  if (!isIndexedDbAvailable()) return null;
  try {
    const record = await getDatabase().assets.get(assetId);
    return record?.blob ?? null;
  } catch {
    return null;
  }
}

export async function getProjectAssetRecord(assetId: string): Promise<ProjectAssetRecord | null> {
  const cached = memoryAssets.get(assetId);
  if (cached) return cached;
  if (!isIndexedDbAvailable()) return null;
  try {
    return (await getDatabase().assets.get(assetId)) ?? null;
  } catch {
    return null;
  }
}

export async function saveAssetRecord(record: ProjectAssetRecord): Promise<void> {
  if (isIndexedDbAvailable()) {
    await getDatabase().assets.put(record);
  }
  memoryAssets.set(record.id, record);
}

export async function saveProjectAssetRecords(records: ProjectAssetRecord[]): Promise<void> {
  if (records.length === 0) return;
  if (isIndexedDbAvailable()) {
    await getDatabase().assets.bulkPut(records);
  }
  for (const record of records) {
    memoryAssets.set(record.id, record);
  }
}

export async function deleteAssetRecord(assetId: string): Promise<void> {
  if (isIndexedDbAvailable()) {
    await getDatabase().assets.delete(assetId);
  }
  memoryAssets.delete(assetId);
}

export function applyMemoryAssetMutations(options: {
  projectId: string;
  put?: ProjectAssetRecord[];
  deleteIds?: string[];
  replaceAll?: boolean;
}): void {
  if (options.replaceAll) {
    clearMemoryAssets(options.projectId);
  } else if (options.deleteIds) {
    for (const id of options.deleteIds) {
      memoryAssets.delete(id);
    }
  }
  if (options.put) {
    for (const record of options.put) {
      memoryAssets.set(record.id, record);
    }
  }
}

export async function deleteProjectAssets(projectId: string): Promise<void> {
  clearMemoryAssets(projectId);
  if (!isIndexedDbAvailable()) return;
  await getDatabase().assets.where('projectId').equals(projectId).delete();
}

export async function replaceProjectAssets(
  projectId: string,
  records: ProjectAssetRecord[],
): Promise<void> {
  clearMemoryAssets(projectId);
  for (const record of records) {
    memoryAssets.set(record.id, record);
  }
  if (!isIndexedDbAvailable()) return;
  const db = getDatabase();
  await db.transaction('rw', db.assets, async () => {
    await db.assets.where('projectId').equals(projectId).delete();
    if (records.length > 0) {
      await db.assets.bulkPut(records);
    }
  });
}

export async function buildDuplicatedProjectAssetRecords(
  sourceProjectId: string,
  targetProjectId: string,
  now = Date.now(),
): Promise<ProjectAssetRecord[]> {
  const sourceMetas = await listProjectAssetMetas(sourceProjectId);
  if (sourceMetas.length === 0) return [];

  const cloned: ProjectAssetRecord[] = [];
  for (const meta of sourceMetas) {
    const blob = await getAssetBlob(meta.id);
    if (!blob) continue;
    cloned.push({
      ...meta,
      id: createId('asset'),
      projectId: targetProjectId,
      createdAt: now,
      updatedAt: now,
      revision: 1,
      blob: blob.slice(0, blob.size, blob.type || meta.mimeType),
    });
  }
  return cloned;
}

export async function duplicateProjectAssets(
  sourceProjectId: string,
  targetProjectId: string,
  now = Date.now(),
): Promise<ProjectAssetMeta[]> {
  const cloned = await buildDuplicatedProjectAssetRecords(sourceProjectId, targetProjectId, now);
  await saveProjectAssetRecords(cloned);
  return cloned.map(stripAssetBlob);
}
