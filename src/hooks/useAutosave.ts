import { useEffect, useRef } from 'react';
import { useWorkspaceStore } from '@/stores/workspace-store';

const AUTOSAVE_DELAY = 700;

export function useAutosave(): void {
  const workspace = useWorkspaceStore((state) => state.workspace);
  const hydrated = useWorkspaceStore((state) => state.hydrated);
  const timerRef = useRef<number | null>(null);
  const lastSerialized = useRef<string>('');

  useEffect(() => {
    if (!hydrated) return undefined;
    const serialized = JSON.stringify(workspace);
    if (serialized === lastSerialized.current) return undefined;
    lastSerialized.current = serialized;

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
