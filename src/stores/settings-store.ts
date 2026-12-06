import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  DEFAULT_PREFERENCES,
  preferenceStateStorage,
  sanitizePreferences,
  type Preferences,
} from '@/features/settings/preferences';

interface SettingsActions {
  update: (patch: Partial<Preferences>) => void;
  resetLayout: () => void;
  resetPreferences: () => void;
}

export type SettingsState = Preferences & SettingsActions;

const LAYOUT_DEFAULTS = {
  splitRatio: DEFAULT_PREFERENCES.splitRatio,
  panelHeight: DEFAULT_PREFERENCES.panelHeight,
  panelOpen: DEFAULT_PREFERENCES.panelOpen,
  previewOpen: DEFAULT_PREFERENCES.previewOpen,
  panelTab: DEFAULT_PREFERENCES.panelTab,
  fitPreview: DEFAULT_PREFERENCES.fitPreview,
} satisfies Partial<Preferences>;

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_PREFERENCES,
      update: (patch) => set((state) => ({ ...state, ...sanitizePreferences({ ...state, ...patch }) })),
      resetLayout: () => set((state) => ({ ...state, ...LAYOUT_DEFAULTS })),
      resetPreferences: () => set((state) => ({ ...state, ...DEFAULT_PREFERENCES })),
    }),
    {
      name: 'code-compiler:preferences:v1',
      version: 1,
      storage: createJSONStorage(() => preferenceStateStorage),
      partialize: (state) => {
        const {
          update: _update,
          resetLayout: _resetLayout,
          resetPreferences: _resetPreferences,
          ...preferences
        } = state;
        return preferences;
      },
      merge: (persisted, current) => ({
        ...current,
        ...sanitizePreferences({ ...current, ...(persisted as Partial<Preferences> | undefined) }),
      }),
    },
  ),
);
