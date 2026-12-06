import { useEffect, useRef } from 'react';
import { useWorkspaceStore } from '@/stores/workspace-store';

const AUTOSAVE_DELAY = 700;

let activeTimer: number | null = null;
let scheduledProjectId: string | null = null;

export function cancelPendingAutosave(projectId?: string): void {
  if (activeTimer === null) return;
  if (projectId && scheduledProjectId !== projectId) return;
  window.clearTimeout(activeTimer);
  activeTimer = null;
  scheduledProjectId = null;
}

export async function flushPendingAutosave(expectedProjectId?: string): Promise<boolean> {
  const state = useWorkspaceStore.getState();
  const targetId = expectedProjectId ?? state.workspace.id;
  if (activeTimer !== null && (!expectedProjectId || scheduledProjectId === expectedProjectId)) {
    window.clearTimeout(activeTimer);
    activeTimer = null;
    scheduledProjectId = null;
  }
  if (!state.persistenceEnabled || !state.activeProject || !targetId) {
    return true;
  }
  if (state.workspace.id !== targetId) return true;
  return state.saveNow({ projectId: targetId });
}

function workspaceSignature(workspace: ReturnType<typeof useWorkspaceStore.getState>['workspace']): string {
  const fileParts = workspace.fileOrder.map((id) => {
    const file = workspace.files[id];
    return file ? `${file.id}:${file.path}:${file.revision}:${file.content.length}` : id;
  });
  return [
    workspace.id,
    workspace.activeFileId ?? '',
    workspace.entryFileId ?? '',
    workspace.activeWebsitePageId ?? '',
    workspace.updatedAt,
    ...fileParts,
  ].join('|');
}

export function useAutosave(): void {
  const workspace = useWorkspaceStore((state) => state.workspace);
  const activeProjectId = useWorkspaceStore((state) => state.activeProject?.id ?? null);
  const hydrated = useWorkspaceStore((state) => state.hydrated);
  const storageSyncCounter = useWorkspaceStore((state) => state.storageSyncCounter);
  const lastSignature = useRef<string>('');
  const lastProjectId = useRef<string | null>(null);
  const lastSyncCounter = useRef<number>(storageSyncCounter);

  useEffect(() => {
    if (!hydrated) return undefined;
    const signature = workspaceSignature(workspace);

    // Reset signature baseline cleanly whenever project switches or reloads from storage.
    if (lastProjectId.current !== activeProjectId || lastSyncCounter.current !== storageSyncCounter) {
      cancelPendingAutosave();
      lastProjectId.current = activeProjectId;
      lastSyncCounter.current = storageSyncCounter;
      lastSignature.current = signature;
      return undefined;
    }

    if (!activeProjectId) return undefined;
    if (signature === lastSignature.current) return undefined;
    lastSignature.current = signature;

    cancelPendingAutosave();
    const targetProjectId = activeProjectId;
    scheduledProjectId = targetProjectId;
    activeTimer = window.setTimeout(() => {
      activeTimer = null;
      scheduledProjectId = null;
      const current = useWorkspaceStore.getState();
      if (current.activeProject?.id !== targetProjectId) return;
      void current.saveNow({ projectId: targetProjectId });
    }, AUTOSAVE_DELAY);

    return () => {
      cancelPendingAutosave(targetProjectId);
    };
  }, [workspace, activeProjectId, hydrated, storageSyncCounter]);
}
