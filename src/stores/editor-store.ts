import { create } from 'zustand';
import type { EditorPosition, NavigationRequest, SourceFileId } from '@/types';

interface EditorState {
  position: EditorPosition;
  navigation: NavigationRequest | null;
  mobileCursor: Record<SourceFileId, EditorPosition>;
  setPosition: (position: EditorPosition) => void;
  requestNavigation: (file: SourceFileId, line: number, column?: number) => void;
  setMobileCursor: (file: SourceFileId, position: EditorPosition) => void;
}

export const useEditorStore = create<EditorState>()((set) => ({
  position: { line: 1, column: 1 },
  navigation: null,
  mobileCursor: {
    html: { line: 1, column: 1 },
    css: { line: 1, column: 1 },
    js: { line: 1, column: 1 },
  },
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
