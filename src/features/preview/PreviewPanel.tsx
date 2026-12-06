import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Monitor,
  RefreshCw,
  SlidersHorizontal,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { PREVIEW_PRESETS, PREVIEW_SIZE_LIMITS } from '@/constants/presets';
import { useRuntimeStore } from '@/stores/runtime-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import type { DeviceKind } from '@/types';
import { usePreviewEngine } from './usePreviewEngine';

const SANDBOX = 'allow-scripts allow-forms allow-modals allow-popups allow-downloads allow-pointer-lock';

const STATUS_LABEL = {
  starting: 'Starting',
  live: 'Live',
  updating: 'Updating',
  paused: 'Paused',
  error: 'Error',
} as const;

const KIND_ICON: Record<DeviceKind, typeof Monitor> = {
  desktop: Monitor,
  tablet: Tablet,
  mobile: Smartphone,
  custom: SlidersHorizontal,
};

function clampSize(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function PreviewPanel() {
  const { iframeRef, reload } = usePreviewEngine();
  const status = useRuntimeStore((state) => state.status);
  const previewBundle = useWorkspaceStore((state) => state.previewBundle);
  const presetId = useSettingsStore((state) => state.previewPresetId);
  const width = useSettingsStore((state) => state.previewWidth);
  const height = useSettingsStore((state) => state.previewHeight);
  const fitPreview = useSettingsStore((state) => state.fitPreview);
  const update = useSettingsStore((state) => state.update);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [available, setAvailable] = useState({ width: 0, height: 0 });
  const [sizeOpen, setSizeOpen] = useState(false);
  const [draftWidth, setDraftWidth] = useState(String(width));
  const [draftHeight, setDraftHeight] = useState(String(height));
  const [fullscreen, setFullscreen] = useState(false);

  const preset = useMemo(
    () => PREVIEW_PRESETS.find((item) => item.id === presetId) ?? null,
    [presetId],
  );
  const KindIcon = preset ? KIND_ICON[preset.kind] : KIND_ICON.custom;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      setAvailable({ width: rect.width, height: rect.height });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setDraftWidth(String(width));
    setDraftHeight(String(height));
  }, [width, height]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === shellRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(() => {
    if (!fullscreen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.fullscreenElement) setFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen]);

  const toggleFullscreen = useCallback(async () => {
    const shell = shellRef.current;
    if (!shell) return;
    if (document.fullscreenElement === shell) {
      await document.exitFullscreen().catch(() => undefined);
      setFullscreen(false);
      return;
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
    }
    try {
      await shell.requestFullscreen();
      setFullscreen(true);
    } catch {
      setFullscreen((value) => !value);
    }
  }, []);

  const applyPreset = (id: string) => {
    if (id === 'custom') {
      update({ previewPresetId: 'custom' });
      return;
    }
    const next = PREVIEW_PRESETS.find((item) => item.id === id);
    if (!next) return;
    update({
      previewPresetId: next.id,
      previewWidth: next.width,
      previewHeight: next.height,
    });
    setSizeOpen(false);
  };

  const applyCustomSize = () => {
    const nextWidth = clampSize(Number(draftWidth), PREVIEW_SIZE_LIMITS.minWidth, PREVIEW_SIZE_LIMITS.maxWidth);
    const nextHeight = clampSize(Number(draftHeight), PREVIEW_SIZE_LIMITS.minHeight, PREVIEW_SIZE_LIMITS.maxHeight);
    setDraftWidth(String(nextWidth));
    setDraftHeight(String(nextHeight));
    update({
      previewPresetId: 'custom',
      previewWidth: nextWidth,
      previewHeight: nextHeight,
    });
    setSizeOpen(false);
  };

  const padding = fullscreen ? 48 : 28;
  const scale = fitPreview
    ? Math.min(
        1,
        Math.max(0.1, (available.width - padding) / width),
        Math.max(0.1, (available.height - padding) / height),
      )
    : 1;

  return (
    <section
      ref={shellRef}
      className={`preview-shell${fullscreen && !document.fullscreenElement ? ' is-pseudo-fullscreen' : ''}`}
      aria-label="Live preview"
    >
      <div className="preview-toolbar">
        <span className="preview-toolbar__label">
          <KindIcon size={13} strokeWidth={1.8} aria-hidden="true" />
          Preview
        </span>

        <select
          className="ui-select"
          aria-label="Preview viewport preset"
          value={preset ? preset.id : 'custom'}
          onChange={(event) => applyPreset(event.target.value)}
        >
          {PREVIEW_PRESETS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
          <option value="custom">Custom — {width} × {height}</option>
        </select>

        <div className="preview-toolbar__size">
          <button
            type="button"
            className="ui-button ui-button--icon"
            aria-label="Custom preview size"
            aria-expanded={sizeOpen}
            data-tooltip="Custom size"
            onClick={() => setSizeOpen((value) => !value)}
          >
            <SlidersHorizontal size={14} strokeWidth={1.8} />
          </button>
          {sizeOpen ? (
            <div className="size-popover" role="dialog" aria-label="Custom preview dimensions">
              <div className="size-popover__row">
                <label className="size-popover__label" htmlFor="preview-width">
                  Width
                </label>
                <input
                  id="preview-width"
                  className="ui-input ui-input--number"
                  type="number"
                  min={PREVIEW_SIZE_LIMITS.minWidth}
                  max={PREVIEW_SIZE_LIMITS.maxWidth}
                  value={draftWidth}
                  onChange={(event) => setDraftWidth(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyCustomSize();
                  }}
                />
              </div>
              <div className="size-popover__row">
                <label className="size-popover__label" htmlFor="preview-height">
                  Height
                </label>
                <input
                  id="preview-height"
                  className="ui-input ui-input--number"
                  type="number"
                  min={PREVIEW_SIZE_LIMITS.minHeight}
                  max={PREVIEW_SIZE_LIMITS.maxHeight}
                  value={draftHeight}
                  onChange={(event) => setDraftHeight(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyCustomSize();
                  }}
                />
              </div>
              <div className="size-popover__row">
                <span className="size-popover__label">Fit to available space</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={fitPreview}
                  aria-label="Fit preview to available space"
                  className="switch"
                  onClick={() => update({ fitPreview: !fitPreview })}
                />
              </div>
              <div className="size-popover__row">
                <span className="size-popover__label" />
                <button type="button" className="ui-button ui-button--bordered ui-button--small" onClick={applyCustomSize}>
                  Apply size
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          className={`ui-button ui-button--small${fitPreview ? ' is-active' : ''}`}
          aria-pressed={fitPreview}
          onClick={() => update({ fitPreview: !fitPreview })}
          data-tooltip="Scale the preview to fit"
        >
          {Math.round(scale * 100)}%
        </button>

        <span className="preview-toolbar__spacer" />

        <span className="preview-status" data-status={status} aria-live="polite">
          <span className="preview-status__dot" aria-hidden="true" />
          {STATUS_LABEL[status]}
        </span>

        <button
          type="button"
          className="ui-button ui-button--icon"
          aria-label="Reload preview"
          data-tooltip="Reload preview (Ctrl+Enter)"
          onClick={reload}
        >
          <RefreshCw size={14} strokeWidth={1.8} />
        </button>
        <button
          type="button"
          className="ui-button ui-button--icon"
          aria-label={fullscreen ? 'Exit fullscreen preview' : 'Fullscreen preview'}
          data-tooltip={fullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen preview'}
          onClick={() => void toggleFullscreen()}
        >
          {fullscreen ? <Minimize2 size={14} strokeWidth={1.8} /> : <Maximize2 size={14} strokeWidth={1.8} />}
        </button>
      </div>

      {previewBundle.unsupportedNotices.length > 0 && previewBundle.activeWebsitePageId ? (
        <div className="preview-notice" role="status">
          {previewBundle.unsupportedNotices.join(' · ')}
        </div>
      ) : null}

      <div ref={canvasRef} className="preview-canvas">
        {!previewBundle.activeWebsitePageId ? (
          <div className="preview-empty" role="status">
            <div className="preview-empty__title">No HTML entry page</div>
            <p className="preview-empty__text">
              Create or import an HTML file to preview the workspace.
            </p>
          </div>
        ) : (
          <div
            className="preview-stage"
            style={{
              width: width * scale,
              height: height * scale,
            }}
          >
            <iframe
              ref={iframeRef}
              className="preview-frame"
              title="Sandboxed live preview"
              sandbox={SANDBOX}
              referrerPolicy="no-referrer"
              style={{
                width,
                height,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            />
            {fitPreview && scale < 0.99 ? (
              <span className="preview-scale-note">
                {Math.round(scale * 100)}% · {width} × {height}
              </span>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
