import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFERENCES, sanitizePreferences } from './preferences';

describe('sanitizePreferences', () => {
  it('returns defaults for arbitrary input', () => {
    for (const input of [null, 'nope', 42, []]) {
      const result = sanitizePreferences(input);
      expect(result.theme).toBe(DEFAULT_PREFERENCES.theme);
      expect(result.activeFile).toBe(DEFAULT_PREFERENCES.activeFile);
      expect(result.fontSize).toBe(DEFAULT_PREFERENCES.fontSize);
      expect(result.splitRatio).toBe(DEFAULT_PREFERENCES.splitRatio);
      expect(result.panelHeight).toBe(DEFAULT_PREFERENCES.panelHeight);
      expect(result.autoPreview).toBe(DEFAULT_PREFERENCES.autoPreview);
    }
  });

  it('restores always-live updates without reopening a hidden preview', () => {
    const result = sanitizePreferences({
      autoPreview: false,
      previewOpen: false,
      mobileView: 'preview',
      splitRatio: 0.6,
      panelOpen: true,
    });
    expect(result.autoPreview).toBe(true);
    expect(result.previewOpen).toBe(false);
    expect(result.mobileView).toBe('editor');
    expect(result.splitRatio).toBe(0.6);
    expect(result.panelOpen).toBe(true);
  });

  it('preserves valid values', () => {
    const result = sanitizePreferences({
      theme: 'light',
      activeFile: 'js',
      fontSize: 16,
      tabSize: 4,
      panelTab: 'terminal',
      previewPresetId: 'mobile-390',
      splitRatio: 0.4,
    });
    expect(result.theme).toBe('light');
    expect(result.activeFile).toBe('js');
    expect(result.fontSize).toBe(16);
    expect(result.tabSize).toBe(4);
    expect(result.panelTab).toBe('terminal');
    expect(result.splitRatio).toBe(0.4);
  });

  it('clamps and repairs invalid values', () => {
    const result = sanitizePreferences({
      fontSize: 900,
      tabSize: 3,
      splitRatio: -2,
      panelHeight: 5000,
      previewWidth: 10,
      previewDebounce: 5,
      theme: 'neon',
      panelTab: 'network',
      fontFamily: 'comic-sans',
    });
    expect(result.fontSize).toBeLessThanOrEqual(24);
    expect(result.tabSize).toBe(DEFAULT_PREFERENCES.tabSize);
    expect(result.splitRatio).toBe(0.25);
    expect(result.panelHeight).toBeLessThanOrEqual(520);
    expect(result.previewWidth).toBeGreaterThanOrEqual(240);
    expect(result.previewDebounce).toBeGreaterThanOrEqual(150);
    expect(result.theme).toBe('dark');
    expect(result.panelTab).toBe('console');
    expect(result.fontFamily).toBe('jetbrains');
  });

  it('marks unknown presets as custom while keeping dimensions', () => {
    const result = sanitizePreferences({ previewPresetId: 'nope', previewWidth: 800, previewHeight: 600 });
    expect(result.previewPresetId).toBe('custom');
    expect(result.previewWidth).toBe(800);
    expect(result.previewHeight).toBe(600);
  });
});
