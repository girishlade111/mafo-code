import { create } from 'zustand';
import type { EditorPosition, NavigationRequest } from '@/types';

interface EditorState {
  position: EditorPosition;
  navigation: NavigationRequest | null;
  mobileCursor: Record<string, EditorPosition>;
  setPosition: (position: EditorPosition) => void;
  requestNavigation: (file: string, line: number, column?: number) => void;
  setMobileCursor: (file: string, position: EditorPosition) => void;
}

export const useEditorStore = create<EditorState>()((set) => ({
  position: { line: 1, column: 1 },
  navigation: null,
  mobileCursor: {},
  setPosition: (position) => set({ position }),
  requestNavigation: (file, line, column = 1) =>
    set((state) => ({
      navigation: {
        file,
        line: Math.max(1, Math.round(line)),
        column: Math.max(1, Math.round(column)),
        nonce: (state.navigation?.nonce ?? 0) + 1,
      },
    })),
  setMobileCursor: (file, position) =>
    set((state) => ({
      mobileCursor: { ...state.mobileCursor, [file]: position },
      position,
    })),
}));
