import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  FileCode2,
  FileText,
  Globe,
  Home,
  ExternalLink,
  Maximize2,
  Minimize2,
  Monitor,
  RefreshCw,
  SlidersHorizontal,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { PREVIEW_PRESETS, PREVIEW_SIZE_LIMITS } from '@/constants/presets';
import { PREVIEW_FRAME_NAME } from '@/main';
import { listHtmlFiles } from '@/services/project/virtual-filesystem';
import { buildStandaloneHtml } from '@/services/archive/html-export';
import { notify } from '@/stores/notification-store';
import { useRuntimeStore } from '@/stores/runtime-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import type { DeviceKind, PreviewStatus, PreviewViewportMode } from '@/types';
import { MarkdownPreview } from './MarkdownPreview';
import { usePreviewEngine } from './usePreviewEngine';

const SANDBOX =
  'allow-scripts allow-forms allow-modals allow-popups allow-downloads allow-pointer-lock';

const STATUS_LABEL: Record<PreviewStatus, string> = {
  starting: 'Starting',
  live: 'Live',
  updating: 'Updating',
  paused: 'Paused',
  error: 'Error',
  warning: 'Warning',
  'missing-page': '404',
};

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

interface SavedViewportSnapshot {
  viewportMode: PreviewViewportMode;
  presetId: string;
  width: number;
  height: number;
  fitPreview: boolean;
}

export function PreviewPanel() {
  const { iframeRef, reload, onIframeLoad } = usePreviewEngine();
  const status = useRuntimeStore((state) => state.status);
  const workspace = useWorkspaceStore((state) => state.workspace);
  const assets = useWorkspaceStore((state) => state.assets);
  const previewBundle = useWorkspaceStore((state) => state.previewBundle);
  const missingPageState = useWorkspaceStore((state) => state.missingPageState);
  const previewMode = useWorkspaceStore((state) => state.previewMode);
  const navigationHistory = useWorkspaceStore((state) => state.navigationHistory);
  const navigationIndex = useWorkspaceStore((state) => state.navigationIndex);
  const setActiveWebsitePage = useWorkspaceStore((state) => state.setActiveWebsitePage);
  const setPreviewMode = useWorkspaceStore((state) => state.setPreviewMode);
  const navigateBack = useWorkspaceStore((state) => state.navigateBack);
  const navigateForward = useWorkspaceStore((state) => state.navigateForward);
  const navigateHome = useWorkspaceStore((state) => state.navigateHome);

  const presetId = useSettingsStore((state) => state.previewPresetId);
  const width = useSettingsStore((state) => state.previewWidth);
  const height = useSettingsStore((state) => state.previewHeight);
  const fitPreview = useSettingsStore((state) => state.fitPreview);
  const update = useSettingsStore((state) => state.update);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const pageMenuRef = useRef<HTMLDivElement | null>(null);
  const presetMenuRef = useRef<HTMLDivElement | null>(null);
  const savedViewportRef = useRef<SavedViewportSnapshot | null>(null);

  const [available, setAvailable] = useState({ width: 0, height: 0 });
  const [viewportMode, setViewportMode] = useState<PreviewViewportMode>('fixed');
  const [sizeOpen, setSizeOpen] = useState(false);
  const [pageMenuOpen, setPageMenuOpen] = useState(false);
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const [draftWidth, setDraftWidth] = useState(String(width));
  const [draftHeight, setDraftHeight] = useState(String(height));
  const [fullscreen, setFullscreen] = useState(false);

  const htmlPages = useMemo(() => listHtmlFiles(workspace), [workspace]);
  const activeEditorFile = workspace.activeFileId
    ? workspace.files[workspace.activeFileId] ?? null
    : null;
  const canShowMarkdown = activeEditorFile?.language === 'markdown';
  const isMarkdownMode = previewMode === 'markdown' && canShowMarkdown && activeEditorFile !== null;
  const activePage = previewBundle.activeWebsitePageId
    ? workspace.files[previewBundle.activeWebsitePageId] ?? null
    : null;
  const activePageLabel = missingPageState
    ? missingPageState.requestedPath
    : activePage?.path ?? 'No HTML page';

  const canGoBack = navigationIndex > 0;
  const canGoForward = navigationIndex >= 0 && navigationIndex < navigationHistory.length - 1;
  const canGoHome = Boolean(
    workspace.entryFileId &&
      workspace.files[workspace.entryFileId] &&
      (workspace.activeWebsitePageId !== workspace.entryFileId || missingPageState),
  );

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
    if (!pageMenuOpen && !presetMenuOpen) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (pageMenuOpen && !pageMenuRef.current?.contains(target)) setPageMenuOpen(false);
      if (presetMenuOpen && !presetMenuRef.current?.contains(target)) setPresetMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPageMenuOpen(false);
        setPresetMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [pageMenuOpen, presetMenuOpen]);

  const restoreSavedViewport = useCallback(() => {
    const saved = savedViewportRef.current;
    if (!saved) return;
    savedViewportRef.current = null;
    setViewportMode(saved.viewportMode);
    update({
      previewPresetId: saved.presetId,
      previewWidth: saved.width,
      previewHeight: saved.height,
      fitPreview: saved.fitPreview,
    });
  }, [update]);

  const enterFullscreenState = useCallback(() => {
    if (!savedViewportRef.current) {
      const currentSettings = useSettingsStore.getState();
      savedViewportRef.current = {
        viewportMode,
        presetId: currentSettings.previewPresetId,
        width: currentSettings.previewWidth,
        height: currentSettings.previewHeight,
        fitPreview: currentSettings.fitPreview,
      };
    }
    setViewportMode('fill');
    setFullscreen(true);
    setSizeOpen(false);
    setPresetMenuOpen(false);
    setPageMenuOpen(false);
  }, [viewportMode]);

  const exitFullscreenState = useCallback(() => {
    setFullscreen(false);
    restoreSavedViewport();
  }, [restoreSavedViewport]);

  useEffect(() => {
    const onChange = () => {
      const isNativeFs = document.fullscreenElement === shellRef.current;
      if (isNativeFs) {
        enterFullscreenState();
      } else if (fullscreen && !document.fullscreenElement) {
        exitFullscreenState();
      }
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [enterFullscreenState, exitFullscreenState, fullscreen]);

  useEffect(() => {
    if (!fullscreen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.fullscreenElement) {
        exitFullscreenState();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen, exitFullscreenState]);

  const toggleFullscreen = useCallback(async () => {
    const shell = shellRef.current;
    if (!shell) return;
    if (fullscreen) {
      if (document.fullscreenElement === shell) {
        await document.exitFullscreen().catch(() => undefined);
      }
      exitFullscreenState();
      return;
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
    }
    enterFullscreenState();
    try {
      await shell.requestFullscreen();
    } catch {
      // Pseudo-fullscreen fallback remains active cleanly.
    }
  }, [fullscreen, enterFullscreenState, exitFullscreenState]);

  const openInNewTab = useCallback(async () => {
    try {
      const { html } = await buildStandaloneHtml(workspace, assets);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (!opened) {
        URL.revokeObjectURL(url);
        notify('warning', 'The browser blocked the new tab. Allow pop-ups to open the preview.');
        return;
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      notify('error', 'Could not open the preview in a new tab.');
    }
  }, [workspace, assets]);

  const applyPreset = (id: string) => {
    setPresetMenuOpen(false);
    if (id === 'fill') {
      setViewportMode('fill');
      setSizeOpen(false);
      return;
    }
    setViewportMode('fixed');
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
    const nextWidth = clampSize(
      Number(draftWidth),
      PREVIEW_SIZE_LIMITS.minWidth,
      PREVIEW_SIZE_LIMITS.maxWidth,
    );
    const nextHeight = clampSize(
      Number(draftHeight),
      PREVIEW_SIZE_LIMITS.minHeight,
      PREVIEW_SIZE_LIMITS.maxHeight,
    );
    setDraftWidth(String(nextWidth));
    setDraftHeight(String(nextHeight));
    setViewportMode('fixed');
    update({
      previewPresetId: 'custom',
      previewWidth: nextWidth,
      previewHeight: nextHeight,
    });
    setSizeOpen(false);
  };

  const isFill = viewportMode === 'fill';
  const padding = fullscreen ? 0 : 28;
  const scale = isFill
    ? 1
    : fitPreview
      ? Math.min(
          1,
          Math.max(0.1, (available.width - padding) / width),
          Math.max(0.1, (available.height - padding) / height),
        )
      : 1;

  const viewportButtonLabel = isFill
    ? 'Fill viewport'
    : preset
      ? preset.label
      : `Custom (${width} × ${height})`;

  const hasRenderablePreview = Boolean(previewBundle.activeWebsitePageId || missingPageState);

  return (
    <section
      ref={shellRef}
      className={`preview-shell${fullscreen && !document.fullscreenElement ? ' is-pseudo-fullscreen' : ''}${isFill || isMarkdownMode ? ' is-fill-viewport' : ''}${isMarkdownMode ? ' is-markdown-mode' : ''}`}
      aria-label={isMarkdownMode ? 'Markdown preview' : 'Live preview'}
    >
      <div className="preview-toolbar">
        {!isMarkdownMode ? (
          <>
            <div className="preview-nav-group" role="group" aria-label="Page navigation">
              <button
                type="button"
                className="ui-button ui-button--icon ui-button--small"
                aria-label="Back to previous page"
                data-tooltip="Back"
                data-tooltip-align="left"
                disabled={!canGoBack}
                onClick={() => navigateBack()}
              >
                <ArrowLeft size={13} strokeWidth={1.8} />
              </button>
              <button
                type="button"
                className="ui-button ui-button--icon ui-button--small"
                aria-label="Forward to next page"
                data-tooltip="Forward"
                data-tooltip-align="left"
                disabled={!canGoForward}
                onClick={() => navigateForward()}
              >
                <ArrowRight size={13} strokeWidth={1.8} />
              </button>
              <button
                type="button"
                className="ui-button ui-button--icon ui-button--small"
                aria-label="Go to entry page"
                data-tooltip="Entry page"
                data-tooltip-align="left"
                disabled={!canGoHome}
                onClick={() => navigateHome()}
              >
                <Home size={13} strokeWidth={1.8} />
              </button>
            </div>

            <div className="menu-anchor preview-page-picker" ref={pageMenuRef}>
              <button
                type="button"
                className="ui-button ui-button--bordered ui-button--small preview-page-trigger"
                aria-haspopup="listbox"
                aria-expanded={pageMenuOpen}
                aria-label={`Current preview page: ${activePageLabel}`}
                disabled={htmlPages.length === 0}
                onClick={() => {
                  setPageMenuOpen((v) => !v);
                  setPresetMenuOpen(false);
                  setSizeOpen(false);
                }}
                title={activePageLabel}
              >
                <FileCode2 size={12} strokeWidth={1.8} aria-hidden="true" />
                <span className="preview-page-trigger__text">{activePageLabel}</span>
                <ChevronDown size={11} strokeWidth={1.8} aria-hidden="true" />
              </button>
              {pageMenuOpen ? (
                <div className="menu preview-dropdown-menu" role="listbox" aria-label="Select preview page">
                  {htmlPages.map((page) => {
                    const selected = !missingPageState && page.id === previewBundle.activeWebsitePageId;
                    return (
                      <button
                        key={page.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        className="menu__item"
                        title={page.path}
                        onClick={() => {
                          setActiveWebsitePage(page.id);
                          setPageMenuOpen(false);
                        }}
                      >
                        <span className="editor-file-menu__path">{page.path}</span>
                        {page.id === workspace.entryFileId ? (
                          <span className="preview-page-tag">entry</span>
                        ) : null}
                        {selected ? <Check size={11} aria-hidden="true" /> : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <div className="menu-anchor" ref={presetMenuRef}>
              <button
                type="button"
                className="ui-button ui-button--bordered ui-button--small preview-preset-trigger"
                aria-haspopup="listbox"
                aria-expanded={presetMenuOpen}
                aria-label="Preview viewport mode"
                onClick={() => {
                  setPresetMenuOpen((v) => !v);
                  setPageMenuOpen(false);
                  setSizeOpen(false);
                }}
              >
                <KindIcon size={12} strokeWidth={1.8} aria-hidden="true" />
                <span className="preview-preset-trigger__text">{viewportButtonLabel}</span>
                <ChevronDown size={11} strokeWidth={1.8} aria-hidden="true" />
              </button>
              {presetMenuOpen ? (
                <div className="menu preview-dropdown-menu" role="listbox" aria-label="Preview viewport presets">
                  <button
                    type="button"
                    role="option"
                    aria-selected={isFill}
                    className="menu__item"
                    onClick={() => applyPreset('fill')}
                  >
                    <span className="editor-file-menu__path">Fill viewport (responsive)</span>
                    {isFill ? <Check size={11} aria-hidden="true" /> : null}
                  </button>
                  <div className="menu__separator" role="separator" />
                  {PREVIEW_PRESETS.map((item) => {
                    const selected = !isFill && preset?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        className="menu__item"
                        onClick={() => applyPreset(item.id)}
                      >
                        <span className="editor-file-menu__path">{item.label}</span>
                        {selected ? <Check size={11} aria-hidden="true" /> : null}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    role="option"
                    aria-selected={!isFill && !preset}
                    className="menu__item"
                    onClick={() => applyPreset('custom')}
                  >
                    <span className="editor-file-menu__path">
                      Custom ({width} × {height})
                    </span>
                    {!isFill && !preset ? <Check size={11} aria-hidden="true" /> : null}
                  </button>
                </div>
              ) : null}
            </div>

            <div className="preview-toolbar__size">
              <button
                type="button"
                className="ui-button ui-button--icon ui-button--small"
                aria-label="Custom preview size"
                aria-expanded={sizeOpen}
                data-tooltip="Custom size"
                onClick={() => {
                  setSizeOpen((value) => !value);
                  setPageMenuOpen(false);
                  setPresetMenuOpen(false);
                }}
              >
                <SlidersHorizontal size={13} strokeWidth={1.8} />
              </button>
              {sizeOpen ? (
                <div className="size-popover" role="dialog" aria-label="Custom preview dimensions">
                  <div className="size-popover__row">
                    <span className="size-popover__label">Fill viewport</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isFill}
                      aria-label="Fill available viewport"
                      className="switch"
                      onClick={() => setViewportMode(isFill ? 'fixed' : 'fill')}
                    />
                  </div>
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
                    <button
                      type="button"
                      className="ui-button ui-button--bordered ui-button--small"
                      onClick={applyCustomSize}
                    >
                      Apply size
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            {!isFill ? (
              <button
                type="button"
                className={`ui-button ui-button--small${fitPreview ? ' is-active' : ''}`}
                aria-pressed={fitPreview}
                onClick={() => update({ fitPreview: !fitPreview })}
                data-tooltip="Scale the preview to fit"
              >
                {Math.round(scale * 100)}%
              </button>
            ) : null}
          </>
        ) : (
          <div className="preview-md-indicator" title={activeEditorFile.path}>
            <FileText size={12} strokeWidth={1.8} aria-hidden="true" />
            <span className="preview-md-indicator__name">{activeEditorFile.path}</span>
            <span className="preview-page-tag">Markdown</span>
          </div>
        )}

        {canShowMarkdown ? (
          <button
            type="button"
            className={`ui-button ui-button--bordered ui-button--small preview-md-toggle${isMarkdownMode ? ' is-active' : ''}`}
            aria-pressed={isMarkdownMode}
            data-tooltip={isMarkdownMode ? 'Show Website Preview' : 'Show Markdown Preview'}
            onClick={() => setPreviewMode(isMarkdownMode ? 'website' : 'markdown')}
          >
            {isMarkdownMode ? (
              <>
                <Globe size={12} strokeWidth={1.8} aria-hidden="true" />
                <span>Show Website Preview</span>
              </>
            ) : (
              <>
                <BookOpen size={12} strokeWidth={1.8} aria-hidden="true" />
                <span>Show Markdown Preview</span>
              </>
            )}
          </button>
        ) : null}

        <span className="preview-toolbar__spacer" />

        {!isMarkdownMode ? (
          <>
            <span className="preview-status" data-status={status} aria-live="polite">
              <span className="preview-status__dot" aria-hidden="true" />
              {STATUS_LABEL[status]}
            </span>

            <button
              type="button"
              className="ui-button ui-button--icon ui-button--small"
              aria-label="Reload preview"
              data-tooltip="Reload preview (Ctrl+Enter)"
              onClick={reload}
            >
              <RefreshCw size={13} strokeWidth={1.8} />
            </button>

            <button
              type="button"
              className="ui-button ui-button--icon ui-button--small"
              aria-label="Open preview in a new tab"
              data-tooltip="Open preview in a new tab"
              onClick={() => void openInNewTab()}
            >
              <ExternalLink size={13} strokeWidth={1.8} />
            </button>
          </>
        ) : null}

        <button
          type="button"
          className="ui-button ui-button--icon ui-button--small"
          aria-label={fullscreen ? 'Exit fullscreen preview' : 'Fullscreen preview'}
          data-tooltip={fullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen preview'}
          onClick={() => void toggleFullscreen()}
        >
          {fullscreen ? <Minimize2 size={13} strokeWidth={1.8} /> : <Maximize2 size={13} strokeWidth={1.8} />}
        </button>
      </div>

      {!isMarkdownMode && previewBundle.unsupportedNotices.length > 0 && hasRenderablePreview ? (
        <div className="preview-notice" role="status">
          {previewBundle.unsupportedNotices.join(' · ')}
        </div>
      ) : null}

      <div ref={canvasRef} className="preview-canvas">
        {isMarkdownMode ? (
          <MarkdownPreview file={activeEditorFile} fullscreen={fullscreen} />
        ) : null}

        {!isMarkdownMode && !hasRenderablePreview ? (
          <div className="preview-empty" role="status">
            <div className="preview-empty__title">No HTML entry page</div>
            <p className="preview-empty__text">
              {canShowMarkdown
                ? 'Select Show Markdown Preview above to render the active Markdown document, or import/create an HTML page for website preview.'
                : 'Create or import an HTML file to preview the workspace.'}
            </p>
          </div>
        ) : null}

        {hasRenderablePreview ? (
          <div
            className="preview-stage"
            hidden={isMarkdownMode}
            style={
              isFill
                ? { width: '100%', height: '100%', margin: 0, display: isMarkdownMode ? 'none' : undefined }
                : { width: width * scale, height: height * scale, display: isMarkdownMode ? 'none' : undefined }
            }
          >
            <iframe
              ref={iframeRef}
              name={PREVIEW_FRAME_NAME}
              className="preview-frame"
              title="Sandboxed live preview"
              sandbox={SANDBOX}
              referrerPolicy="no-referrer"
              onLoad={onIframeLoad}
              style={
                isFill
                  ? { width: '100%', height: '100%', transform: 'none', border: 0 }
                  : {
                      width,
                      height,
                      transform: `scale(${scale})`,
                      transformOrigin: 'top left',
                    }
              }
            />
            {!isFill && fitPreview && scale < 0.99 ? (
              <span className="preview-scale-note">
                {Math.round(scale * 100)}% · {width} × {height}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
