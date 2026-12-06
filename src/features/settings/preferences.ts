import { DEFAULT_PREVIEW_PRESET, PREVIEW_PRESETS } from '@/constants/presets';
import type { PanelTab, SourceFileId, ThemeName } from '@/types';
import { isSourceFileId } from '@/constants/files';

export type EditorFontFamily = 'jetbrains' | 'cascadia' | 'consolas' | 'monospace';

export const EDITOR_FONT_OPTIONS: ReadonlyArray<{ value: EditorFontFamily; label: string }> = [
  { value: 'jetbrains', label: 'JetBrains Mono' },
  { value: 'cascadia', label: 'Cascadia Code' },
  { value: 'consolas', label: 'Consolas' },
  { value: 'monospace', label: 'System Monospace' },
];

export const FONT_FAMILY_STACKS: Record<EditorFontFamily, string> = {
  jetbrains: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
  cascadia: '"Cascadia Code", "JetBrains Mono", Consolas, monospace',
  consolas: 'Consolas, "Cascadia Code", "Courier New", monospace',
  monospace: 'ui-monospace, SFMono-Regular, Menlo, Monaco, monospace',
};

export interface Preferences {
  theme: ThemeName;
  activeFile: SourceFileId;
  fontSize: number;
  fontFamily: EditorFontFamily;
  tabSize: number;
  wordWrap: boolean;
  lineNumbers: boolean;
  minimap: boolean;
  autoCloseBrackets: boolean;
  autoIndent: boolean;
  autoPreview: boolean;
  previewDebounce: number;
  previewPresetId: string;
  previewWidth: number;
  previewHeight: number;
  fitPreview: boolean;
  splitRatio: number;
  panelHeight: number;
  panelOpen: boolean;
  previewOpen: boolean;
  panelTab: PanelTab;
  consoleAutoScroll: boolean;
  consolePreserveLogs: boolean;
  mobileView: 'editor' | 'preview';
}

export const DEFAULT_PREFERENCES: Preferences = {
  theme: 'dark',
  activeFile: 'html',
  fontSize: 13,
  fontFamily: 'jetbrains',
  tabSize: 2,
  wordWrap: true,
  lineNumbers: true,
  minimap: false,
  autoCloseBrackets: true,
  autoIndent: true,
  autoPreview: true,
  previewDebounce: 320,
  previewPresetId: DEFAULT_PREVIEW_PRESET.id,
  previewWidth: DEFAULT_PREVIEW_PRESET.width,
  previewHeight: DEFAULT_PREVIEW_PRESET.height,
  fitPreview: true,
  splitRatio: 0.5,
  panelHeight: 190,
  panelOpen: true,
  previewOpen: true,
  panelTab: 'console',
  consoleAutoScroll: true,
  consolePreserveLogs: false,
  mobileView: 'editor',
};

const PANEL_TABS: PanelTab[] = ['console', 'problems', 'terminal'];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function asFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function sanitizePreferences(input: unknown): Preferences {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const preset = PREVIEW_PRESETS.find((item) => item.id === raw.previewPresetId);
  const width = asFiniteNumber(raw.previewWidth);
  const height = asFiniteNumber(raw.previewHeight);
  const split = asFiniteNumber(raw.splitRatio);
  const panelHeight = asFiniteNumber(raw.panelHeight);
  const debounce = asFiniteNumber(raw.previewDebounce);
  const fontSize = asFiniteNumber(raw.fontSize);
  const tabSize = asFiniteNumber(raw.tabSize);

  const theme: ThemeName = raw.theme === 'light' || raw.theme === 'dark' ? raw.theme : 'dark';
  const activeFile = isSourceFileId(raw.activeFile) ? raw.activeFile : 'html';
  const panelTab = PANEL_TABS.includes(raw.panelTab as PanelTab)
    ? (raw.panelTab as PanelTab)
    : 'console';
  const fontFamily = EDITOR_FONT_OPTIONS.some((option) => option.value === raw.fontFamily)
    ? (raw.fontFamily as EditorFontFamily)
    : 'jetbrains';
  const previewOpen = asBoolean(raw.previewOpen, DEFAULT_PREFERENCES.previewOpen);
  const mobileView = previewOpen && raw.mobileView === 'preview' ? 'preview' : 'editor';

  return {
    theme,
    activeFile,
    fontSize: fontSize !== null ? clamp(Math.round(fontSize), 10, 24) : DEFAULT_PREFERENCES.fontSize,
    fontFamily,
    tabSize:
      tabSize !== null && [2, 4, 8].includes(Math.round(tabSize))
        ? Math.round(tabSize)
        : DEFAULT_PREFERENCES.tabSize,
    wordWrap: asBoolean(raw.wordWrap, DEFAULT_PREFERENCES.wordWrap),
    lineNumbers: asBoolean(raw.lineNumbers, DEFAULT_PREFERENCES.lineNumbers),
    minimap: asBoolean(raw.minimap, DEFAULT_PREFERENCES.minimap),
    autoCloseBrackets: asBoolean(raw.autoCloseBrackets, DEFAULT_PREFERENCES.autoCloseBrackets),
    autoIndent: asBoolean(raw.autoIndent, DEFAULT_PREFERENCES.autoIndent),
    autoPreview: true,
    previewDebounce:
      debounce !== null ? clamp(Math.round(debounce), 150, 1500) : DEFAULT_PREFERENCES.previewDebounce,
    previewPresetId: preset ? preset.id : 'custom',
    previewWidth: width !== null ? clamp(Math.round(width), 240, 2560) : DEFAULT_PREFERENCES.previewWidth,
    previewHeight:
      height !== null ? clamp(Math.round(height), 240, 1600) : DEFAULT_PREFERENCES.previewHeight,
    fitPreview: asBoolean(raw.fitPreview, DEFAULT_PREFERENCES.fitPreview),
    splitRatio: split !== null ? clamp(split, 0.25, 0.75) : DEFAULT_PREFERENCES.splitRatio,
    panelHeight:
      panelHeight !== null ? clamp(Math.round(panelHeight), 120, 520) : DEFAULT_PREFERENCES.panelHeight,
    panelOpen: asBoolean(raw.panelOpen, DEFAULT_PREFERENCES.panelOpen),
    previewOpen,
    panelTab,
    consoleAutoScroll: asBoolean(raw.consoleAutoScroll, DEFAULT_PREFERENCES.consoleAutoScroll),
    consolePreserveLogs: asBoolean(
      raw.consolePreserveLogs,
      DEFAULT_PREFERENCES.consolePreserveLogs,
    ),
    mobileView,
  };
}

export const safeStorage: Storage | null = (() => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const probe = '__cc_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null;
  }
})();

export const preferenceStateStorage = {
  getItem: (name: string): string | null => {
    try {
      return safeStorage?.getItem(name) ?? null;
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    try {
      safeStorage?.setItem(name, value);
    } catch {
      // Preference writes are best-effort. Source code persistence has its own status.
    }
  },
  removeItem: (name: string): void => {
    try {
      safeStorage?.removeItem(name);
    } catch {
      // Ignore storage failures.
    }
  },
};
