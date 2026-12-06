import { useEffect, useRef, useState } from 'react';
import { BookOpen, AlertTriangle } from 'lucide-react';
import type { Problem, ProjectFile } from '@/types';
import { MarkdownAssetUrlCache } from '@/services/markdown/markdown-assets';
import { renderMarkdownDocument } from '@/services/markdown/markdown-renderer';
import { findFileByPath } from '@/services/project/virtual-filesystem';
import { useDiagnosticsStore } from '@/stores/diagnostics-store';
import { notify } from '@/stores/notification-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

interface MarkdownPreviewProps {
  file: ProjectFile;
  fullscreen?: boolean;
}

function escapeCssIdent(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}

function buildMissingAssetNode(path: string, alt: string): HTMLElement {
  const wrapper = document.createElement('span');
  wrapper.className = 'md-image-missing';
  wrapper.setAttribute('data-md-missing', '1');
  wrapper.setAttribute('role', 'img');
  wrapper.setAttribute('aria-label', alt || `Missing image: ${path}`);
  wrapper.textContent = alt ? `Missing asset (${path}): ${alt}` : `Missing asset: ${path}`;
  return wrapper;
}

export function MarkdownPreview({ file, fullscreen = false }: MarkdownPreviewProps) {
  const projectId = useWorkspaceStore((state) => state.workspace.id);
  const assets = useWorkspaceStore((state) => state.assets);
  const openMarkdownDocument = useWorkspaceStore((state) => state.openMarkdownDocument);
  const openWebsiteFromMarkdown = useWorkspaceStore((state) => state.openWebsiteFromMarkdown);
  const selectFile = useWorkspaceStore((state) => state.selectFile);
  const updateSettings = useSettingsStore((state) => state.update);

  const [loadingParser, setLoadingParser] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [missingAssets, setMissingAssets] = useState<string[]>([]);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLElement | null>(null);
  const assetCacheRef = useRef<MarkdownAssetUrlCache | null>(null);
  const activeRunIdRef = useRef(0);
  const activeAbortRef = useRef<AbortController | null>(null);
  const lastFileIdRef = useRef<string | null>(null);
  const pendingHashRef = useRef<string>('');
  const renderTimerRef = useRef<number | null>(null);

  if (!assetCacheRef.current) {
    assetCacheRef.current = new MarkdownAssetUrlCache();
  }

  // Cleanup active Blob URLs and Markdown diagnostics when exiting Markdown preview or switching project.
  useEffect(() => {
    const cache = assetCacheRef.current;
    return () => {
      if (renderTimerRef.current !== null) {
        window.clearTimeout(renderTimerRef.current);
        renderTimerRef.current = null;
      }
      activeAbortRef.current?.abort();
      cache?.releaseAll();
      useDiagnosticsStore.getState().clearMarkdownProblems();
    };
  }, [projectId]);

  useEffect(() => {
    const runId = ++activeRunIdRef.current;
    const isFileSwitch = lastFileIdRef.current !== file.id;
    lastFileIdRef.current = file.id;

    if (renderTimerRef.current !== null) {
      window.clearTimeout(renderTimerRef.current);
      renderTimerRef.current = null;
    }

    const delayMs = isFileSwitch ? 0 : 100;

    renderTimerRef.current = window.setTimeout(() => {
      renderTimerRef.current = null;
      activeAbortRef.current?.abort();
      const abortController = new AbortController();
      activeAbortRef.current = abortController;

      void (async () => {
        try {
          const rendered = await renderMarkdownDocument(file.content, {
            sourcePath: file.path,
          });
          if (abortController.signal.aborted || activeRunIdRef.current !== runId) {
            return;
          }

          const cache = assetCacheRef.current;
          const resolved = cache
            ? await cache.resolveAssets(
                projectId,
                rendered.referencedLocalAssets,
                assets,
                abortController.signal,
              )
            : { urls: {}, missing: rendered.referencedLocalAssets };

          if (abortController.signal.aborted || activeRunIdRef.current !== runId) {
            return;
          }

          setLoadingParser(false);
          setRenderError(null);
          setMissingAssets(resolved.missing);

          const problems: Problem[] = resolved.missing.map((missingPath) => ({
            id: `md-asset:${file.id}:${missingPath}`,
            severity: 'warning',
            origin: 'resource',
            sourceCategory: 'markdown-resource',
            sourceLabel: 'Markdown',
            file: file.id,
            message: `Missing local image in Markdown: ${missingPath}`,
            detail: `Referenced from ${file.path}`,
          }));
          for (const unsafe of rendered.unsafeReferences) {
            problems.push({
              id: `md-unsafe:${file.id}:${unsafe.raw}`,
              severity: 'warning',
              origin: 'resource',
              sourceCategory: 'markdown-resource',
              sourceLabel: 'Markdown Security',
              file: file.id,
              message: unsafe.reason,
              detail: `Reference in ${file.path}: ${unsafe.raw}`,
            });
          }
          useDiagnosticsStore.getState().setMarkdownProblems(problems);

          const container = contentRef.current;
          const scroller = scrollerRef.current;
          if (!container) return;

          const prevScrollTop = isFileSwitch ? 0 : scroller?.scrollTop ?? 0;
          container.innerHTML = rendered.html;

          const localImgs = container.querySelectorAll<HTMLImageElement>('img[data-md-asset-path]');
          localImgs.forEach((img) => {
            const assetPath = img.getAttribute('data-md-asset-path') ?? '';
            const alt = img.getAttribute('data-md-alt') ?? img.alt ?? '';
            const blobUrl = resolved.urls[assetPath];
            if (!blobUrl) {
              img.replaceWith(buildMissingAssetNode(assetPath, alt));
              return;
            }
            img.src = blobUrl;
            img.addEventListener(
              'error',
              () => {
                if (img.isConnected) {
                  img.replaceWith(buildMissingAssetNode(assetPath, alt));
                }
              },
              { once: true },
            );
          });

          if (scroller) {
            if (pendingHashRef.current) {
              const targetId = pendingHashRef.current.replace(/^#/, '');
              pendingHashRef.current = '';
              const target = container.querySelector<HTMLElement>(`#${escapeCssIdent(targetId)}`);
              if (target) {
                target.scrollIntoView({ behavior: 'auto', block: 'start' });
              } else {
                scroller.scrollTop = 0;
              }
            } else {
              scroller.scrollTop = prevScrollTop;
            }
          }
        } catch (error) {
          if (abortController.signal.aborted || activeRunIdRef.current !== runId) {
            return;
          }
          setLoadingParser(false);
          setRenderError(
            error instanceof Error ? error.message : 'Unable to render Markdown document.',
          );
        }
      })();
    }, delayMs);

    return () => {
      if (renderTimerRef.current !== null) {
        window.clearTimeout(renderTimerRef.current);
        renderTimerRef.current = null;
      }
      activeAbortRef.current?.abort();
    };
  }, [file.id, file.path, file.content, projectId, assets]);

  const handleLinkClick = (event: React.MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement | null;
    const anchor = target?.closest<HTMLAnchorElement>('a');
    if (!anchor) return;

    const kind = anchor.getAttribute('data-md-link-kind');
    if (!kind) return;

    if (kind === 'external') {
      // Allow browser default opening target="_blank" rel="noopener noreferrer" safely.
      return;
    }

    event.preventDefault();
    const container = contentRef.current;

    if (kind === 'fragment') {
      const rawHash = anchor.getAttribute('data-md-hash') ?? anchor.getAttribute('href') ?? '';
      const id = rawHash.replace(/^#/, '');
      if (!id || !container) return;
      let decoded = id;
      try {
        decoded = decodeURIComponent(id);
      } catch {
        decoded = id;
      }
      const el =
        container.querySelector<HTMLElement>(`#${escapeCssIdent(decoded)}`) ??
        container.querySelector<HTMLElement>(`#${escapeCssIdent(id)}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    const targetPath = anchor.getAttribute('data-md-path') ?? '';
    const hash = anchor.getAttribute('data-md-hash') ?? '';
    const query = anchor.getAttribute('data-md-query') ?? '';
    if (!targetPath) return;

    const ws = useWorkspaceStore.getState().workspace;
    const linkedFile = findFileByPath(ws, targetPath);

    if (kind === 'markdown') {
      if (!linkedFile || linkedFile.language !== 'markdown') {
        notify('warning', `Linked Markdown document not found: ${targetPath}`);
        useDiagnosticsStore.getState().setMarkdownProblems([
          {
            id: `md-link:${file.id}:${targetPath}`,
            severity: 'warning',
            origin: 'resource',
            sourceCategory: 'markdown-resource',
            sourceLabel: 'Markdown',
            file: file.id,
            message: `Missing linked Markdown file: ${targetPath}`,
            detail: `Linked from ${file.path}`,
          },
        ]);
        return;
      }
      pendingHashRef.current = hash;
      openMarkdownDocument(linkedFile.id);
      updateSettings({ activeFile: linkedFile.id });
      return;
    }

    if (kind === 'html') {
      if (!linkedFile || linkedFile.language !== 'html') {
        notify('warning', `Linked HTML page not found: ${targetPath}`);
        return;
      }
      openWebsiteFromMarkdown(linkedFile.id, { query, hash });
      return;
    }

    if (linkedFile) {
      selectFile(linkedFile.id);
      updateSettings({ activeFile: linkedFile.id });
    } else {
      notify('warning', `Linked file not found in project: ${targetPath}`);
    }
  };

  return (
    <div
      ref={scrollerRef}
      className={`md-preview${fullscreen ? ' md-preview--fullscreen' : ''}`}
      data-markdown-path={file.path}
    >
      {renderError ? (
        <div className="md-preview__error" role="alert">
          <AlertTriangle size={15} strokeWidth={1.8} aria-hidden="true" />
          <span>{renderError}</span>
        </div>
      ) : null}

      {missingAssets.length > 0 ? (
        <div className="md-preview__notice" role="status">
          <AlertTriangle size={12} strokeWidth={1.8} aria-hidden="true" />
          <span>
            {missingAssets.length} missing local image{missingAssets.length === 1 ? '' : 's'} (
            {missingAssets[0]})
          </span>
        </div>
      ) : null}

      {loadingParser ? (
        <div className="md-preview__loading" role="status" aria-live="polite">
          <BookOpen size={15} strokeWidth={1.7} aria-hidden="true" />
          <span>Rendering Markdown document…</span>
        </div>
      ) : null}

      <article
        ref={contentRef}
        className="md-doc"
        aria-label={`Rendered Markdown preview for ${file.path}`}
        hidden={loadingParser}
        onClick={handleLinkClick}
      />
    </div>
  );
}
