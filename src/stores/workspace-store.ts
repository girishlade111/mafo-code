import { create } from 'zustand';
import { DEFAULT_SOURCES } from '@/constants/files';
import type { SaveStatus, SourceFileId, SourceFiles } from '@/types';
import {
  describeStorageError,
  loadWorkspace,
  saveWorkspace,
} from '@/services/storage/workspace-repository';

interface WorkspaceState {
  sources: SourceFiles;
  hydrated: boolean;
  persistenceEnabled: boolean;
  saveStatus: SaveStatus;
  saveError: string | null;
  lastSavedAt: number | null;
  hydrate: () => Promise<void>;
  setSource: (file: SourceFileId, value: string) => void;
  saveNow: (options?: { explicit?: boolean }) => Promise<boolean>;
  applySources: (sources: Partial<SourceFiles>, options?: { persist?: boolean }) => Promise<boolean>;
  resetSources: () => Promise<void>;
}

let hydrationPromise: Promise<void> | null = null;

export const useWorkspaceStore = create<WorkspaceState>()((set, get) => ({
  sources: { ...DEFAULT_SOURCES },
  hydrated: false,
  persistenceEnabled: false,
  saveStatus: 'loading',
  saveError: null,
  lastSavedAt: null,

  hydrate: () => {
    if (hydrationPromise) return hydrationPromise;
    hydrationPromise = (async () => {
      const result = await loadWorkspace();
      if (result.status === 'found') {
        set({
          sources: result.sources,
          hydrated: true,
          persistenceEnabled: true,
          saveStatus: 'saved',
          lastSavedAt: result.updatedAt,
          saveError: null,
        });
        return;
      }
      if (result.status === 'empty') {
        set({
          sources: { ...DEFAULT_SOURCES },
          hydrated: true,
          persistenceEnabled: true,
          saveStatus: 'idle',
          saveError: null,
        });
        await get().saveNow();
        return;
      }
      set({
        sources: { ...DEFAULT_SOURCES },
        hydrated: true,
        persistenceEnabled: false,
        saveStatus: result.status === 'invalid' ? 'error' : 'unavailable',
        saveError:
          result.status === 'invalid'
            ? `${result.message} Existing local code was left untouched. Export a backup before saving.`
            : result.message,
      });
    })();
    return hydrationPromise;
  },

  setSource: (file, value) => {
    set((state) => state.sources[file] === value ? state : {
      sources: { ...state.sources, [file]: value },
    });
  },

  saveNow: async (options) => {
    const { sources, persistenceEnabled } = get();
    if (!persistenceEnabled && !options?.explicit) {
      return false;
    }
    set({ saveStatus: 'saving', saveError: null });
    try {
      const savedAt = await saveWorkspace(sources);
      set({ saveStatus: 'saved', lastSavedAt: savedAt, persistenceEnabled: true, saveError: null });
      return true;
    } catch (error) {
      set({
        saveStatus: 'error',
        saveError: describeStorageError(error),
      });
      return false;
    }
  },

  applySources: async (partial, options) => {
    set((state) => ({ sources: { ...state.sources, ...partial } }));
    if (options?.persist === false) return true;
    return get().saveNow({ explicit: true });
  },

  resetSources: async () => {
    set((state) => ({
      sources: { ...DEFAULT_SOURCES },
      saveStatus: state.persistenceEnabled ? 'saving' : state.saveStatus,
    }));
    await get().saveNow({ explicit: true });
  },
}));
