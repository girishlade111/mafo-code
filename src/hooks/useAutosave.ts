import { useEffect, useRef } from 'react';
import { useWorkspaceStore } from '@/stores/workspace-store';

const AUTOSAVE_DELAY = 700;

function workspaceSignature(workspace: ReturnType<typeof useWorkspaceStore.getState>['workspace']): string {
  const fileParts = workspace.fileOrder.map((id) => {
    const file = workspace.files[id];
    return file ? `${file.id}:${file.path}:${file.revision}:${file.content.length}` : id;
  });
  return [
    workspace.activeFileId ?? '',
    workspace.entryFileId ?? '',
    workspace.activeWebsitePageId ?? '',
    workspace.updatedAt,
    ...fileParts,
  ].join('|');
}

export function useAutosave(): void {
  const workspace = useWorkspaceStore((state) => state.workspace);
  const hydrated = useWorkspaceStore((state) => state.hydrated);
  const timerRef = useRef<number | null>(null);
  const lastSignature = useRef<string>('');
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!hydrated) return undefined;
    const signature = workspaceSignature(workspace);
    if (!initializedRef.current) {
      initializedRef.current = true;
      lastSignature.current = signature;
      return undefined;
    }
    if (signature === lastSignature.current) return undefined;
    lastSignature.current = signature;

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void useWorkspaceStore.getState().saveNow();
    }, AUTOSAVE_DELAY);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [workspace, hydrated]);
}
