import type { ProjectAssetRecord, VirtualNavigationEntry } from '@/types';
import type { ProjectAssetMutations } from '@/services/storage/workspace-repository';

/**
 * Module-level guards for the workspace store: write queues, in-flight save
 * tokens, staged asset mutations and deleted-project tracking. Kept out of the
 * store file so the store body stays about state and actions.
 */

interface PendingAssetOps {
  put: Map<string, ProjectAssetRecord>;
  deleteIds: Set<string>;
  replaceAll: boolean;
}

export const deletedProjectIds = new Set<string>();
export const inFlightSaves = new Map<string, number>();
const projectWriteQueues = new Map<string, Promise<unknown>>();
export const pendingAssetOps = new Map<string, PendingAssetOps>();

let tabSyncUnsubscribe: (() => void) | null = null;
let lastNotifiedRemoteSaveAt = 0;

export function getTabSyncUnsubscribe(): (() => void) | null {
  return tabSyncUnsubscribe;
}

export function setTabSyncUnsubscribe(unsubscribe: (() => void) | null): void {
  tabSyncUnsubscribe = unsubscribe;
}

export function getLastNotifiedRemoteSaveAt(): number {
  return lastNotifiedRemoteSaveAt;
}

export function setLastNotifiedRemoteSaveAt(value: number): void {
  lastNotifiedRemoteSaveAt = value;
}

export function enqueueProjectWrite<T>(projectId: string, task: () => Promise<T>): Promise<T> {
  const previous = projectWriteQueues.get(projectId) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(task);
  const tracked = next
    .then(
      () => undefined,
      () => undefined,
    )
    .finally(() => {
      if (projectWriteQueues.get(projectId) === tracked) {
        projectWriteQueues.delete(projectId);
      }
    });
  projectWriteQueues.set(projectId, tracked);
  return next;
}

export function stagePendingAssetOps(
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

export function consumePendingAssetMutations(projectId: string): ProjectAssetMutations | undefined {
  const entry = pendingAssetOps.get(projectId);
  if (!entry) return undefined;
  return {
    put: entry.put.size > 0 ? [...entry.put.values()] : undefined,
    deleteIds: entry.deleteIds.size > 0 ? [...entry.deleteIds] : undefined,
    replaceAll: entry.replaceAll || undefined,
  };
}

export function clearPendingAssetOps(projectId?: string): void {
  if (projectId) pendingAssetOps.delete(projectId);
  else pendingAssetOps.clear();
}

export function resetWorkspaceRuntimeGuards(): void {
  deletedProjectIds.clear();
  inFlightSaves.clear();
  projectWriteQueues.clear();
  pendingAssetOps.clear();
  lastNotifiedRemoteSaveAt = 0;
}

const MAX_NAV_HISTORY = 200;

export function appendNavEntry(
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
