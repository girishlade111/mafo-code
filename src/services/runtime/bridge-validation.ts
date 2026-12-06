import type { LogArgument, LogLevel } from '@/types';

export const MAX_MESSAGE_BYTES = 24_000;
const MAX_TEXT = 8_000;
const MAX_STACK = 8_000;
const MAX_ARGS = 24;
const LOG_LEVELS: LogLevel[] = ['log', 'info', 'warn', 'error', 'debug'];

interface BaseMessage {
  instanceId: string;
  revision: number;
}

export interface ConsoleMessage extends BaseMessage {
  type: 'console';
  payload: { level: LogLevel; args: LogArgument[]; timestamp: number };
}

export interface ConsoleClearMessage extends BaseMessage {
  type: 'console-clear';
  payload: Record<string, never>;
}

export interface RuntimeErrorMessage extends BaseMessage {
  type: 'runtime-error';
  payload: {
    message: string;
    filename: string;
    lineno: number;
    colno: number;
    stack: string;
  };
}

export interface PromiseRejectionMessage extends BaseMessage {
  type: 'promise-rejection';
  payload: { message: string; stack: string };
}

export interface ResourceErrorMessage extends BaseMessage {
  type: 'resource-error';
  payload: { tag: string; url: string; message: string };
}

export interface PreviewReadyMessage extends BaseMessage {
  type: 'preview-ready';
  payload: { ready: boolean };
}

export interface CssAppliedMessage extends BaseMessage {
  type: 'css-applied';
  payload: Record<string, never>;
}

export interface ScrollPositionMessage extends BaseMessage {
  type: 'scroll-position';
  payload: { x: number; y: number };
}

export interface NavigateMessage extends BaseMessage {
  type: 'navigate';
  payload: { href: string; replace: boolean };
}

export interface NavigateBackMessage extends BaseMessage {
  type: 'navigate-back';
  payload: Record<string, never>;
}

export interface NavigateHomeMessage extends BaseMessage {
  type: 'navigate-home';
  payload: Record<string, never>;
}

export interface FetchResourceMessage extends BaseMessage {
  type: 'fetch-resource';
  payload: { requestId: string; url: string; method: string };
}

export interface AssetsRequestMessage extends BaseMessage {
  type: 'assets-request';
  payload: { paths: string[] };
}

export interface UnsupportedCapabilityMessage extends BaseMessage {
  type: 'unsupported-capability';
  payload: { capability: string; message: string };
}

export interface HistoryStateMessage extends BaseMessage {
  type: 'history-state';
  payload: { mode: 'push' | 'replace'; url: string };
}

export interface MissingResourceMessage extends BaseMessage {
  type: 'missing-resource';
  payload: { tag: string; path: string };
}

export type ValidatedRuntimeMessage =
  | ConsoleMessage
  | ConsoleClearMessage
  | RuntimeErrorMessage
  | PromiseRejectionMessage
  | ResourceErrorMessage
  | PreviewReadyMessage
  | CssAppliedMessage
  | ScrollPositionMessage
  | NavigateMessage
  | NavigateBackMessage
  | NavigateHomeMessage
  | FetchResourceMessage
  | AssetsRequestMessage
  | UnsupportedCapabilityMessage
  | HistoryStateMessage
  | MissingResourceMessage;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown, limit = MAX_TEXT): string | null {
  return typeof value === 'string' && value.length <= limit ? value : null;
}

function numberInRange(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
    ? value
    : null;
}

function parseArgs(value: unknown): LogArgument[] | null {
  if (!Array.isArray(value) || value.length > MAX_ARGS) return null;
  const args: LogArgument[] = [];
  for (const item of value) {
    if (!isRecord(item)) return null;
    const itemText = text(item.text, MAX_TEXT);
    if (itemText === null) return null;
    if (item.detail === undefined) {
      args.push({ text: itemText });
      continue;
    }
    const detail = text(item.detail, MAX_TEXT);
    if (detail === null) return null;
    args.push({ text: itemText, detail });
  }
  return args;
}

/**
 * Strictly validates messages coming from an opaque-origin sandboxed iframe.
 * Validation is intentionally independent of origin strings.
 */
export function parseRuntimeMessage(raw: unknown): ValidatedRuntimeMessage | null {
  if (!isRecord(raw)) return null;
  if (raw.__codeCompiler !== 1) return null;
  const instanceId = raw.instanceId;
  const revision = raw.revision;
  if (typeof instanceId !== 'string' || instanceId.length < 4 || instanceId.length > 100) return null;
  if (typeof revision !== 'number' || !Number.isInteger(revision) || revision < 0) return null;
  if (!isRecord(raw.payload)) return null;

  try {
    if (JSON.stringify(raw).length > MAX_MESSAGE_BYTES) return null;
  } catch {
    return null;
  }

  const type = raw.type;
  const payload = raw.payload;

  switch (type) {
    case 'console': {
      const level = payload.level;
      if (typeof level !== 'string' || !LOG_LEVELS.includes(level as LogLevel)) return null;
      const args = parseArgs(payload.args);
      if (!args) return null;
      const timestamp = numberInRange(payload.timestamp, 0, 9_999_999_999_999) ?? Date.now();
      return {
        instanceId,
        revision,
        type,
        payload: { level: level as LogLevel, args, timestamp },
      };
    }
    case 'console-clear':
      return { instanceId, revision, type, payload: {} };
    case 'runtime-error': {
      const message = text(payload.message, 2_000);
      const filename = text(payload.filename, 1_000);
      const stack = text(payload.stack, MAX_STACK);
      const lineno = numberInRange(payload.lineno, 0, 10_000_000);
      const colno = numberInRange(payload.colno, 0, 10_000_000);
      if (message === null || filename === null || stack === null || lineno === null || colno === null) {
        return null;
      }
      return {
        instanceId,
        revision,
        type,
        payload: { message, filename, lineno, colno, stack },
      };
    }
    case 'promise-rejection': {
      const message = text(payload.message, 2_000);
      const stack = text(payload.stack, MAX_STACK);
      if (message === null || stack === null) return null;
      return { instanceId, revision, type, payload: { message, stack } };
    }
    case 'resource-error': {
      const url = text(payload.url, 2_000);
      const tag = text(payload.tag, 24);
      const message = text(payload.message, 500);
      if (url === null || tag === null || message === null) return null;
      return { instanceId, revision, type, payload: { tag, url, message } };
    }
    case 'preview-ready':
      return {
        instanceId,
        revision,
        type,
        payload: { ready: payload.ready === true },
      };
    case 'css-applied':
      return { instanceId, revision, type, payload: {} };
    case 'scroll-position': {
      const x = numberInRange(payload.x, 0, 1_000_000);
      const y = numberInRange(payload.y, 0, 1_000_000);
      if (x === null || y === null) return null;
      return { instanceId, revision, type, payload: { x, y } };
    }
    case 'navigate': {
      const href = text(payload.href, 2_000);
      if (href === null) return null;
      return {
        instanceId,
        revision,
        type,
        payload: { href, replace: payload.replace === true },
      };
    }
    case 'navigate-back':
      return { instanceId, revision, type, payload: {} };
    case 'navigate-home':
      return { instanceId, revision, type, payload: {} };
    case 'fetch-resource': {
      const requestId = text(payload.requestId, 80);
      const url = text(payload.url, 2_000);
      const method = text(payload.method, 16);
      if (requestId === null || url === null || method === null) return null;
      return {
        instanceId,
        revision,
        type,
        payload: { requestId, url, method: method.toUpperCase() },
      };
    }
    case 'assets-request': {
      if (!Array.isArray(payload.paths) || payload.paths.length > 500) return null;
      const paths: string[] = [];
      for (const item of payload.paths) {
        const path = text(item, 500);
        if (path === null) return null;
        paths.push(path);
      }
      return {
        instanceId,
        revision,
        type,
        payload: { paths },
      };
    }
    case 'unsupported-capability': {
      const capability = text(payload.capability, 120);
      const message = text(payload.message, 1_000);
      if (capability === null || message === null) return null;
      return {
        instanceId,
        revision,
        type,
        payload: { capability, message },
      };
    }
    case 'history-state': {
      const mode = payload.mode === 'replace' ? 'replace' : payload.mode === 'push' ? 'push' : null;
      const url = text(payload.url, 2_000);
      if (!mode || url === null) return null;
      return {
        instanceId,
        revision,
        type,
        payload: { mode, url },
      };
    }
    case 'missing-resource': {
      const tag = text(payload.tag, 24);
      const path = text(payload.path, 2_000);
      if (tag === null || path === null) return null;
      return {
        instanceId,
        revision,
        type,
        payload: { tag, path },
      };
    }
    default:
      return null;
  }
}
