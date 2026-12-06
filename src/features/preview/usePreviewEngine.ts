import { useCallback, useEffect, useRef } from 'react';
import type { LogEntry, Problem, SourceFiles } from '@/types';
import { buildPreviewDocument } from '@/services/runtime/document-builder';
import { parseRuntimeMessage } from '@/services/runtime/bridge-validation';
import { resolvePreviewChange } from '@/services/runtime/preview-update';
import { createId, createInstanceId } from '@/utils/id';
import { useDiagnosticsStore } from '@/stores/diagnostics-store';
import { useRuntimeStore } from '@/stores/runtime-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
interface PreviewEngine {
  iframeRef: React.RefObject<HTMLIFrameElement>;
  reload: () => void;
}

function runtimeProblem(
  message: string,
  detail: string,
  line?: number,
  column?: number,
): Problem {
  return {
    id: `runtime:${createId('problem')}`,
    severity: 'error',
    origin: 'runtime',
    sourceLabel: 'Runtime',
    file: 'js',
    line,
    column,
    message,
    detail: detail || undefined,
    approximateLocation: true,
  };
}

export function usePreviewEngine(): PreviewEngine {
  const sources = useWorkspaceStore((state) => state.sources);
  const autoPreview = useSettingsStore((state) => state.autoPreview);
  const previewDebounce = useSettingsStore((state) => state.previewDebounce);
  const keepLogs = useSettingsStore((state) => state.consolePreserveLogs);
  const restartNonce = useRuntimeStore((state) => state.restartNonce);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const instanceIdRef = useRef<string>('');
  const revisionRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const lastSourcesRef = useRef<SourceFiles | null>(null);
  const scrollRef = useRef({ x: 0, y: 0 });
  const readyRef = useRef(false);
  const autoPreviewRef = useRef(autoPreview);
  const keepLogsRef = useRef(keepLogs);
  const pendingCssRef = useRef<string | null>(null);

  autoPreviewRef.current = autoPreview;
  keepLogsRef.current = keepLogs;

  const loadDocument = useCallback((next: SourceFiles) => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    pendingCssRef.current = null;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const revision = revisionRef.current + 1;
    revisionRef.current = revision;
    const instanceId = createInstanceId();
    instanceIdRef.current = instanceId;
    readyRef.current = false;

    try {
      const document = buildPreviewDocument(next, {
        instanceId,
        revision,
        restoreScroll: scrollRef.current,
      });
      useRuntimeStore.getState().beginRun(revision, { preserveLogs: keepLogsRef.current });
      useDiagnosticsStore.getState().clearRuntimeProblems();
      useRuntimeStore.getState().setLastError(null);
      useRuntimeStore.getState().setStatus('updating');
      iframe.srcdoc = document;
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

  const applyCss = useCallback((css: string) => {
    const iframe = iframeRef.current;
    const instanceId = instanceIdRef.current;
    if (!iframe || !instanceId) return false;
    const target = iframe.contentWindow;
    if (!target) return false;
    if (!readyRef.current) {
      pendingCssRef.current = css;
      return false;
    }
    target.postMessage(
      {
        __ccHost: 1,
        instanceId,
        type: 'css-update',
        css,
      },
      '*',
    );
    useRuntimeStore.getState().setStatus('updating');
    return true;
  }, []);

  const reload = useCallback(() => {
    loadDocument(useWorkspaceStore.getState().sources);
  }, [loadDocument]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<unknown>) => {
      const iframe = iframeRef.current;
      if (!iframe || event.source !== iframe.contentWindow) return;
      const message = parseRuntimeMessage(event.data);
      if (!message) return;
      if (message.instanceId !== instanceIdRef.current) return;
      if (message.revision !== revisionRef.current) return;

      const runtime = useRuntimeStore.getState();
      const diagnostics = useDiagnosticsStore.getState();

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
          const { message: text, stack, lineno, colno } = message.payload;
          runtime.addLog({
            id: createId('log'),
            level: 'error',
            args: [{ text: `Uncaught ${text}`, detail: stack || undefined }],
            timestamp: Date.now(),
            origin: 'user',
            stack: stack || undefined,
          });
          diagnostics.setRuntimeProblems([
            runtimeProblem(text, stack || '', lineno || undefined, colno || undefined),
          ]);
          runtime.setStatus('error');
          runtime.setLastError(text);
          break;
        }
        case 'promise-rejection': {
          const { message: text, stack } = message.payload;
          runtime.addLog({
            id: createId('log'),
            level: 'error',
            args: [{ text: `Unhandled promise rejection: ${text}`, detail: stack || undefined }],
            timestamp: Date.now(),
            origin: 'user',
            stack: stack || undefined,
          });
          diagnostics.setRuntimeProblems([
            runtimeProblem(`Unhandled promise rejection: ${text}`, stack),
          ]);
          runtime.setStatus('error');
          runtime.setLastError(`Unhandled promise rejection: ${text}`);
          break;
        }
        case 'resource-error': {
          const problem: Problem = {
            id: `resource:${createId('problem')}`,
            severity: 'warning',
            origin: 'resource',
            sourceLabel: 'Network',
            file: null,
            message: `${message.payload.message} (${message.payload.tag})`,
            detail: message.payload.url || undefined,
          };
          diagnostics.setRuntimeProblems([problem]);
          runtime.addLog({
            id: createId('log'),
            level: 'warn',
            args: [{ text: problem.message, detail: problem.detail }],
            timestamp: Date.now(),
            origin: 'system',
          });
          break;
        }
        case 'preview-ready': {
          readyRef.current = true;
          runtime.setStatus('live');
          if (pendingCssRef.current !== null) {
            const css = pendingCssRef.current;
            pendingCssRef.current = null;
            applyCss(css);
          }
          break;
        }
        case 'css-applied':
          runtime.setStatus('live');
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
  }, [applyCss]);

  useEffect(() => {
    const previous = lastSourcesRef.current;
    lastSourcesRef.current = sources;

    if (!previous) {
      loadDocument(sources);
      return undefined;
    }

    const change = resolvePreviewChange(previous, sources);
    if (change === 'none') return undefined;

    if (!autoPreview) {
      useRuntimeStore.getState().setStatus('paused');
      return undefined;
    }

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (change === 'css' && applyCss(sources.css)) return;
      loadDocument(sources);
    }, previewDebounce);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [sources, autoPreview, previewDebounce, loadDocument, applyCss]);

  const wasPausedRef = useRef(!autoPreview);
  useEffect(() => {
    if (autoPreview && wasPausedRef.current) {
      loadDocument(useWorkspaceStore.getState().sources);
    }
    if (!autoPreview) {
      useRuntimeStore.getState().setStatus('paused');
    }
    wasPausedRef.current = !autoPreview;
  }, [autoPreview, loadDocument]);

  const lastRestartRef = useRef(restartNonce);
  useEffect(() => {
    if (restartNonce === lastRestartRef.current) return;
    lastRestartRef.current = restartNonce;
    loadDocument(useWorkspaceStore.getState().sources);
  }, [restartNonce, loadDocument]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  return { iframeRef, reload };
}
