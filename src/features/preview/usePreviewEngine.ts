import { useCallback, useEffect, useRef } from 'react';
import type { LogEntry, PreviewStatus, Problem } from '@/types';
import { isScriptLanguage } from '@/types';
import {
  buildMissingPageDocument,
  composePreviewDocument,
  type MissingResourceDiagnostic,
} from '@/services/runtime/document-builder';
import { parseRuntimeMessage } from '@/services/runtime/bridge-validation';
import { resolveBundleChange } from '@/services/runtime/preview-update';
import { runtimeAssetRegistry } from '@/services/runtime/asset-registry';
import {
  classifiedErrorToProblem,
  classifyRuntimeError,
} from '@/services/runtime/error-classification';
import { getAssetBlob } from '@/services/storage/asset-repository';
import { readBlobArrayBuffer } from '@/utils/blob';
import { resolveProjectReference } from '@/services/project/project-paths';
import { findFileByPath } from '@/services/project/virtual-filesystem';
import type { PreviewBundle } from '@/services/project/preview-adapter';
import { createId, createInstanceId } from '@/utils/id';
import { useDiagnosticsStore } from '@/stores/diagnostics-store';
import { useRuntimeStore } from '@/stores/runtime-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

interface PreviewEngine {
  iframeRef: React.RefObject<HTMLIFrameElement>;
  reload: () => void;
  onIframeLoad: () => void;
}

function missingResourceProblem(
  item: MissingResourceDiagnostic,
  referencingFileId: string | null,
): Problem {
  return {
    id: `resource:${item.referencingFile}:${item.missingPath}`,
    severity: 'warning',
    origin: 'resource',
    sourceCategory: 'project-resource',
    sourceLabel: item.kind === 'css' ? 'Stylesheet' : item.kind === 'js' ? 'Script' : 'Asset',
    file: referencingFileId,
    message: `Missing ${item.kind} resource: ${item.missingPath}`,
    detail: `Referenced from ${item.referencingFile}`,
  };
}

export function usePreviewEngine(): PreviewEngine {
  const workspace = useWorkspaceStore((state) => state.workspace);
  const assets = useWorkspaceStore((state) => state.assets);
  const previewBundle = useWorkspaceStore((state) => state.previewBundle);
  const missingPageState = useWorkspaceStore((state) => state.missingPageState);
  const currentHash = useWorkspaceStore((state) => state.currentHash);
  const hasEntryPage = Boolean(previewBundle.activeWebsitePageId || missingPageState);
  const previewDebounce = useSettingsStore((state) => state.previewDebounce);
  const keepLogs = useSettingsStore((state) => state.consolePreserveLogs);
  const restartNonce = useRuntimeStore((state) => state.restartNonce);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const instanceIdRef = useRef<string>('');
  const projectIdRef = useRef<string | null>(null);
  const revisionRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const probeTimerRef = useRef<number | null>(null);
  const lastBundleRef = useRef<PreviewBundle | null>(null);
  const lastProjectIdRef = useRef<string | null>(null);
  const lastMissingKeyRef = useRef<string | null>(null);
  const scrollRef = useRef({ x: 0, y: 0 });
  const readyRef = useRef(false);
  const keepLogsRef = useRef(keepLogs);
  const cssTimeoutRef = useRef<number | null>(null);
  const recoveryAttemptsRef = useRef(0);
  const navigationGenerationRef = useRef(0);
  const pendingStatusRef = useRef<PreviewStatus>('live');
  const rateLimitRef = useRef<{ instanceId: string; windowStart: number; count: number; warned: boolean }>({
    instanceId: '',
    windowStart: 0,
    count: 0,
    warned: false,
  });
  const navRateLimitRef = useRef<{ windowStart: number; count: number; warned: boolean }>({
    windowStart: 0,
    count: 0,
    warned: false,
  });

  keepLogsRef.current = keepLogs;

  const loadDocument = useCallback((options?: { resetRecovery?: boolean }) => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    if (options?.resetRecovery !== false) {
      recoveryAttemptsRef.current = 0;
    }
    navigationGenerationRef.current += 1;

    if (cssTimeoutRef.current !== null) {
      window.clearTimeout(cssTimeoutRef.current);
      cssTimeoutRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (probeTimerRef.current !== null) {
      window.clearTimeout(probeTimerRef.current);
      probeTimerRef.current = null;
    }

    if (instanceIdRef.current) {
      runtimeAssetRegistry.releaseRuntimeInstance(instanceIdRef.current);
    }

    const state = useWorkspaceStore.getState();
    const ws = state.workspace;
    const bundle = state.previewBundle;
    const missing = state.missingPageState;
    const pageFile = bundle.activeWebsitePageId ? ws.files[bundle.activeWebsitePageId] : null;

    if (!pageFile && !missing) return;

    const revision = revisionRef.current + 1;
    revisionRef.current = revision;
    const instanceId = createInstanceId();
    instanceIdRef.current = instanceId;
    projectIdRef.current = ws.id;
    readyRef.current = false;

    try {
      let documentHtml = '';
      const staticDiagnostics: Problem[] = [];
      let nextReadyStatus: PreviewStatus = 'live';

      if (missing && !pageFile) {
        documentHtml = buildMissingPageDocument({
          requestedPath: missing.requestedPath,
          fromPath: missing.fromPath,
          instanceId,
          revision,
        });
        const fromFile = findFileByPath(ws, missing.fromPath);
        staticDiagnostics.push({
          id: `missing-page:${missing.fromPath}:${missing.requestedPath}`,
          severity: 'warning',
          origin: 'resource',
          sourceLabel: 'Navigation',
          file: fromFile?.id ?? null,
          message: `Missing local page: ${missing.requestedPath}`,
          detail: `Linked from ${missing.fromPath}`,
        });
        nextReadyStatus = 'missing-page';
      } else if (pageFile) {
        const composed = composePreviewDocument({
          workspace: ws,
          pageFile,
          assets: state.assets,
          instanceId,
          revision,
          restoreScroll: scrollRef.current,
          restoreHash: state.currentHash,
        });
        documentHtml = composed.html;

        if (missing) {
          const fromFile = findFileByPath(ws, missing.fromPath);
          staticDiagnostics.push({
            id: `missing-page:${missing.fromPath}:${missing.requestedPath}`,
            severity: 'warning',
            origin: 'resource',
            sourceLabel: 'Navigation',
            file: fromFile?.id ?? null,
            message: `Missing local page: ${missing.requestedPath} (showing ${pageFile.path})`,
            detail: `Linked from ${missing.fromPath}`,
          });
          nextReadyStatus = 'missing-page';
        }

        for (const item of composed.missingResources) {
          const refFile = findFileByPath(ws, item.referencingFile);
          staticDiagnostics.push(missingResourceProblem(item, refFile?.id ?? null));
        }
        for (const warning of composed.warnings) {
          staticDiagnostics.push({
            id: `warn:${warning}`,
            severity: 'warning',
            origin: 'resource',
            sourceLabel: 'Runtime',
            file: pageFile.id,
            message: warning,
          });
        }
        if (nextReadyStatus === 'live' && staticDiagnostics.length > 0) {
          nextReadyStatus = 'warning';
        }
      }

      pendingStatusRef.current = nextReadyStatus;
      useRuntimeStore.getState().beginRun(revision, { preserveLogs: keepLogsRef.current });
      useDiagnosticsStore.getState().setRuntimeProblems(staticDiagnostics);
      useRuntimeStore.getState().setLastError(null);
      useRuntimeStore.getState().setStatus('updating');

      if (staticDiagnostics.length > 0) {
        useRuntimeStore
          .getState()
          .addSystemLog(staticDiagnostics[0].message, 'warn');
      }

      iframe.srcdoc = documentHtml;
      lastBundleRef.current = bundle;
      lastProjectIdRef.current = ws.id;
      lastMissingKeyRef.current = missing ? `${missing.fromPath}->${missing.requestedPath}` : null;
    } catch (error) {
      useRuntimeStore.getState().setStatus('error');
      useRuntimeStore
        .getState()
        .addSystemLog(
          error instanceof Error ? error.message : 'The preview document could not be built.',
          'error',
        );
    }
  }, []);

  const applyCssPatches = useCallback(
    (patches: Array<{ stylesheetPath: string; css: string; hasAssetTokens: boolean }>) => {
      const iframe = iframeRef.current;
      const instanceId = instanceIdRef.current;
      if (!iframe || !instanceId) return false;
      const target = iframe.contentWindow;
      if (!target) return false;
      if (!readyRef.current || cssTimeoutRef.current !== null) return false;

      for (const patch of patches) {
        target.postMessage(
          {
            __ccHost: 1,
            instanceId,
            type: 'css-update',
            stylesheetPath: patch.stylesheetPath,
            css: patch.css,
            hasAssetTokens: patch.hasAssetTokens,
          },
          '*',
        );
      }

      useRuntimeStore.getState().setStatus('updating');
      cssTimeoutRef.current = window.setTimeout(() => {
        cssTimeoutRef.current = null;
        loadDocument();
      }, 750);
      return true;
    },
    [loadDocument],
  );

  const reload = useCallback(() => {
    scrollRef.current = { x: 0, y: 0 };
    loadDocument();
  }, [loadDocument]);

  const recoverEscapedNavigation = useCallback(
    (reason: string) => {
      if (probeTimerRef.current !== null) {
        window.clearTimeout(probeTimerRef.current);
        probeTimerRef.current = null;
      }
      if (recoveryAttemptsRef.current >= 2) {
        useRuntimeStore.getState().setStatus('error');
        useRuntimeStore.getState().setLastError(reason);
        useRuntimeStore.getState().addSystemLog(reason, 'error');
        return;
      }
      recoveryAttemptsRef.current += 1;
      useRuntimeStore.getState().addSystemLog(reason, 'warn');
      useDiagnosticsStore.getState().addRuntimeProblem({
        id: `escape:${revisionRef.current}:${recoveryAttemptsRef.current}`,
        severity: 'warning',
        origin: 'runtime',
        sourceCategory: 'sandbox-compatibility',
        sourceLabel: 'Navigation',
        file: useWorkspaceStore.getState().previewBundle.activeWebsitePageId,
        message: reason,
      });
      loadDocument({ resetRecovery: false });
    },
    [loadDocument],
  );

  const onIframeLoad = useCallback(() => {
    if (!instanceIdRef.current || readyRef.current) return;
    if (probeTimerRef.current !== null) window.clearTimeout(probeTimerRef.current);
    const expectedInstance = instanceIdRef.current;
    const expectedRevision = revisionRef.current;
    const expectedGeneration = navigationGenerationRef.current;
    const expectedProjectId = projectIdRef.current;
    const iframe = iframeRef.current;
    try {
      iframe?.contentWindow?.postMessage(
        { __ccHost: 1, instanceId: expectedInstance, type: 'probe' },
        '*',
      );
    } catch {
      // Ignore postMessage failure.
    }
    probeTimerRef.current = window.setTimeout(() => {
      probeTimerRef.current = null;
      if (
        readyRef.current ||
        instanceIdRef.current !== expectedInstance ||
        revisionRef.current !== expectedRevision ||
        navigationGenerationRef.current !== expectedGeneration ||
        projectIdRef.current !== expectedProjectId
      ) {
        return;
      }
      // If the iframe loaded without ever sending a validated runtime handshake,
      // recover to the active virtual project page cleanly.
      if (useWorkspaceStore.getState().previewBundle.activeWebsitePageId) {
        recoverEscapedNavigation(
          'Preview navigated outside the virtual project without a valid runtime handshake. Restored active page.',
        );
      }
    }, 650);
  }, [recoverEscapedNavigation]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<unknown>) => {
      const iframe = iframeRef.current;
      if (!iframe || event.source !== iframe.contentWindow) return;

      // Secondary defense: host startup guard signaled that host app attempted to boot in preview.
      if (
        event.data &&
        typeof event.data === 'object' &&
        (event.data as { __codeCompilerHostFallback?: unknown }).__codeCompilerHostFallback === 1
      ) {
        recoverEscapedNavigation(
          'Blocked an unexpected navigation that attempted to load the host application inside preview. Restored virtual project page.',
        );
        return;
      }

      const message = parseRuntimeMessage(event.data);
      if (!message) return;
      if (message.instanceId !== instanceIdRef.current) return;
      if (message.revision !== revisionRef.current) return;

      const wsState = useWorkspaceStore.getState();
      if (projectIdRef.current && wsState.workspace.id !== projectIdRef.current) {
        return;
      }

      const runtime = useRuntimeStore.getState();
      const diagnostics = useDiagnosticsStore.getState();

      // Throttle noisy bursts from untrusted scripts and bound navigation/lifecycle control signals.
      const isNavSignal =
        message.type === 'navigate' ||
        message.type === 'navigate-back' ||
        message.type === 'navigate-home';
      const isLifecycleSignal =
        message.type === 'preview-ready' || message.type === 'css-applied';

      if (isNavSignal) {
        const nowMs = Date.now();
        const navRl = navRateLimitRef.current;
        if (nowMs - navRl.windowStart >= 1000) {
          navRl.windowStart = nowMs;
          navRl.count = 0;
          navRl.warned = false;
        }
        navRl.count += 1;
        if (navRl.count > 20) {
          if (!navRl.warned) {
            navRl.warned = true;
            runtime.addSystemLog('Preview navigation rate limit reached; throttling rapid redirects.', 'warn');
          }
          return;
        }
      } else if (!isLifecycleSignal) {
        const nowMs = Date.now();
        const rl = rateLimitRef.current;
        if (rl.instanceId !== message.instanceId || nowMs - rl.windowStart >= 1000) {
          rl.instanceId = message.instanceId;
          rl.windowStart = nowMs;
          rl.count = 0;
          rl.warned = false;
        }
        rl.count += 1;
        if (rl.count > 120) {
          if (!rl.warned) {
            rl.warned = true;
            runtime.addSystemLog('Preview message rate limit reached; throttling noisy output.', 'warn');
          }
          return;
        }
      }

      switch (message.type) {
        case 'console': {
          const entry: LogEntry = {
            id: createId('log'),
            level: message.payload.level,
            args: message.payload.args,
            timestamp: message.payload.timestamp,
            origin: 'user',
          };
          runtime.addLog(entry);
          break;
        }
        case 'console-clear':
          runtime.clearLogs();
          break;
        case 'runtime-error': {
          const { message: text, filename, stack, lineno, colno } = message.payload;
          const classified = classifyRuntimeError({
            message: text,
            filename,
            lineno,
            colno,
            stack,
            files: wsState.workspace.files,
            activePageId: wsState.previewBundle.activeWebsitePageId,
          });
          runtime.addLog({
            id: createId('log'),
            level: classified.fatalToPreview ? 'error' : 'warn',
            args: [{ text: classified.fatalToPreview ? `Uncaught ${text}` : classified.message, detail: classified.detail || undefined }],
            timestamp: Date.now(),
            origin: classified.category === 'browser-extension' ? 'system' : 'user',
            stack: classified.detail || undefined,
          });
          diagnostics.addRuntimeProblem(classifiedErrorToProblem(classified));
          if (classified.fatalToPreview) {
            runtime.setStatus('error');
            runtime.setLastError(classified.message);
          } else if (runtime.status === 'live') {
            runtime.setStatus('warning');
          }
          break;
        }
        case 'promise-rejection': {
          const { message: text, stack } = message.payload;
          const classified = classifyRuntimeError({
            message: text,
            stack,
            files: wsState.workspace.files,
            activePageId: wsState.previewBundle.activeWebsitePageId,
            isPromiseRejection: true,
          });
          runtime.addLog({
            id: createId('log'),
            level: classified.fatalToPreview ? 'error' : 'warn',
            args: [{ text: classified.message, detail: classified.detail || undefined }],
            timestamp: Date.now(),
            origin: classified.category === 'browser-extension' ? 'system' : 'user',
            stack: classified.detail || undefined,
          });
          diagnostics.addRuntimeProblem(classifiedErrorToProblem(classified));
          if (classified.fatalToPreview) {
            runtime.setStatus('error');
            runtime.setLastError(classified.message);
          } else if (runtime.status === 'live') {
            runtime.setStatus('warning');
          }
          break;
        }
        case 'missing-resource': {
          const problem = missingResourceProblem(
            {
              referencingFile: wsState.previewBundle.activeWebsitePagePath ?? 'index.html',
              missingPath: message.payload.path,
              kind: 'asset',
            },
            wsState.previewBundle.activeWebsitePageId,
          );
          diagnostics.addRuntimeProblem(problem);
          runtime.addSystemLog(problem.message, 'warn');
          if (runtime.status === 'live') {
            runtime.setStatus('warning');
          }
          break;
        }
        case 'resource-error': {
          const problem: Problem = {
            id: `resource:${createId('problem')}`,
            severity: 'warning',
            origin: 'resource',
            sourceCategory: 'project-resource',
            sourceLabel: 'Resource',
            file: wsState.previewBundle.activeWebsitePageId,
            message: `${message.payload.message} (${message.payload.tag})`,
            detail: message.payload.url || undefined,
          };
          diagnostics.addRuntimeProblem(problem);
          runtime.addLog({
            id: createId('log'),
            level: 'warn',
            args: [{ text: problem.message, detail: problem.detail }],
            timestamp: Date.now(),
            origin: 'system',
          });
          if (runtime.status === 'live') {
            runtime.setStatus('warning');
          }
          break;
        }
        case 'unsupported-capability': {
          const problem: Problem = {
            id: `cap:${message.payload.capability}:${createId('problem')}`,
            severity: 'warning',
            origin: 'runtime',
            sourceCategory: 'sandbox-compatibility',
            sourceLabel: 'Compatibility',
            file: wsState.previewBundle.activeWebsitePageId,
            message: message.payload.message,
          };
          diagnostics.addRuntimeProblem(problem);
          runtime.addSystemLog(message.payload.message, 'warn');
          if (runtime.status === 'live') {
            runtime.setStatus('warning');
          }
          break;
        }
        case 'navigate': {
          scrollRef.current = { x: 0, y: 0 };
          wsState.navigatePreview(message.payload.href, {
            replace: message.payload.replace,
          });
          break;
        }
        case 'navigate-back': {
          scrollRef.current = { x: 0, y: 0 };
          wsState.navigateBack();
          break;
        }
        case 'navigate-home': {
          scrollRef.current = { x: 0, y: 0 };
          wsState.navigateHome();
          break;
        }
        case 'assets-request': {
          const targetProjectId = wsState.workspace.id;
          const expectedInstance = message.instanceId;
          const expectedRevision = message.revision;
          const requestedPaths = message.payload.paths;

          void (async () => {
            const currentWs = useWorkspaceStore.getState();
            if (
              currentWs.workspace.id !== targetProjectId ||
              instanceIdRef.current !== expectedInstance ||
              revisionRef.current !== expectedRevision
            ) {
              return;
            }

            const transferList: ArrayBuffer[] = [];
            const payloadAssets: Array<{
              path: string;
              found: boolean;
              mimeType?: string;
              buffer?: ArrayBuffer;
            }> = [];

            for (const reqPath of requestedPaths) {
              const assetMeta = Object.values(currentWs.assets).find(
                (a) => a.path === reqPath && a.projectId === targetProjectId,
              );
              if (!assetMeta) {
                payloadAssets.push({ path: reqPath, found: false });
                continue;
              }
              const blob = await getAssetBlob(assetMeta.id);
              if (!blob) {
                payloadAssets.push({ path: reqPath, found: false });
                continue;
              }
              const buffer = await readBlobArrayBuffer(blob);
              transferList.push(buffer);
              payloadAssets.push({
                path: reqPath,
                found: true,
                mimeType: assetMeta.mimeType,
                buffer,
              });
              runtimeAssetRegistry.recordRuntimeDelivery(targetProjectId, expectedInstance, assetMeta);
            }

            const targetWin = iframeRef.current?.contentWindow;
            if (
              !targetWin ||
              instanceIdRef.current !== expectedInstance ||
              revisionRef.current !== expectedRevision
            ) {
              return;
            }
            targetWin.postMessage(
              {
                __ccHost: 1,
                instanceId: expectedInstance,
                type: 'assets-hydrate',
                assets: payloadAssets,
              },
              '*',
              transferList,
            );
          })();
          break;
        }
        case 'fetch-resource': {
          const { requestId, url, method } = message.payload;
          const targetProjectId = wsState.workspace.id;
          const expectedInstance = message.instanceId;
          const expectedRevision = message.revision;
          const activePagePath = wsState.previewBundle.activeWebsitePagePath ?? 'index.html';
          const resolvedPath = resolveProjectReference(url, activePagePath) ?? url;

          const file = findFileByPath(wsState.workspace, resolvedPath);
          let status = 404;
          let contentType = 'application/json; charset=utf-8';
          let body = JSON.stringify({ error: `Not found: ${resolvedPath}` });

          if (file) {
            status = 200;
            body = method === 'HEAD' ? '' : file.content;
            contentType =
              file.language === 'json'
                ? 'application/json; charset=utf-8'
                : file.language === 'html'
                  ? 'text/html; charset=utf-8'
                  : file.language === 'css'
                    ? 'text/css; charset=utf-8'
                    : isScriptLanguage(file.language)
                      ? 'text/javascript; charset=utf-8'
                      : 'text/plain; charset=utf-8';
          } else {
            const problem = missingResourceProblem(
              {
                referencingFile: activePagePath,
                missingPath: resolvedPath,
                kind: 'asset',
              },
              wsState.previewBundle.activeWebsitePageId,
            );
            diagnostics.addRuntimeProblem(problem);
            runtime.addSystemLog(`fetch("${url}") 404: ${resolvedPath} not found in project.`, 'warn');
            if (runtime.status === 'live') runtime.setStatus('warning');
          }

          if (
            instanceIdRef.current === expectedInstance &&
            revisionRef.current === expectedRevision &&
            useWorkspaceStore.getState().workspace.id === targetProjectId
          ) {
            iframe.contentWindow?.postMessage(
              {
                __ccHost: 1,
                instanceId: expectedInstance,
                type: 'fetch-resource-response',
                requestId,
                status,
                contentType,
                body,
              },
              '*',
            );
          }
          break;
        }
        case 'history-state': {
          // Recorded silently without throwing SecurityError inside opaque srcdoc.
          break;
        }
        case 'preview-ready': {
          if (readyRef.current) break;
          readyRef.current = true;
          if (probeTimerRef.current !== null) {
            window.clearTimeout(probeTimerRef.current);
            probeTimerRef.current = null;
          }
          if (!runtime.lastError) {
            runtime.setStatus(pendingStatusRef.current);
          }
          break;
        }
        case 'css-applied':
          if (cssTimeoutRef.current === null) break;
          window.clearTimeout(cssTimeoutRef.current);
          cssTimeoutRef.current = null;
          runtime.setStatus(runtime.lastError ? 'error' : pendingStatusRef.current);
          break;
        case 'scroll-position':
          scrollRef.current = { x: message.payload.x, y: message.payload.y };
          break;
        default:
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [recoverEscapedNavigation]);

  useEffect(() => {
    if (!hasEntryPage) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (cssTimeoutRef.current !== null) {
        window.clearTimeout(cssTimeoutRef.current);
        cssTimeoutRef.current = null;
      }
      if (probeTimerRef.current !== null) {
        window.clearTimeout(probeTimerRef.current);
        probeTimerRef.current = null;
      }
      lastBundleRef.current = null;
      lastProjectIdRef.current = null;
      lastMissingKeyRef.current = null;
      readyRef.current = false;
      useDiagnosticsStore.getState().clearRuntimeProblems();
      useRuntimeStore.getState().setLastError(null);
      useRuntimeStore.getState().setStatus('paused');
      return undefined;
    }

    const previous = lastBundleRef.current;
    const missingKey = missingPageState
      ? `${missingPageState.fromPath}->${missingPageState.requestedPath}`
      : null;

    if (!previous || lastProjectIdRef.current !== workspace.id || lastMissingKeyRef.current !== missingKey) {
      loadDocument();
      return undefined;
    }

    const diff = resolveBundleChange(previous, previewBundle, workspace.id, lastProjectIdRef.current);
    if (diff.kind === 'none') return undefined;

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (diff.kind === 'css' && applyCssPatches(diff.cssPatches)) {
        lastBundleRef.current = previewBundle;
        return;
      }
      loadDocument();
    }, previewDebounce);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [
    hasEntryPage,
    workspace.id,
    assets,
    previewBundle,
    missingPageState,
    currentHash,
    previewDebounce,
    loadDocument,
    applyCssPatches,
  ]);

  const lastRestartRef = useRef(restartNonce);
  useEffect(() => {
    if (restartNonce === lastRestartRef.current) return;
    lastRestartRef.current = restartNonce;
    const state = useWorkspaceStore.getState();
    if (!state.previewBundle.activeWebsitePageId && !state.missingPageState) return;
    loadDocument();
  }, [restartNonce, loadDocument]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (cssTimeoutRef.current !== null) window.clearTimeout(cssTimeoutRef.current);
      if (probeTimerRef.current !== null) window.clearTimeout(probeTimerRef.current);
      if (instanceIdRef.current) {
        runtimeAssetRegistry.releaseRuntimeInstance(instanceIdRef.current);
      }
    },
    [],
  );

  return { iframeRef, reload, onIframeLoad };
}
