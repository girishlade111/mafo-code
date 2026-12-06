import { create } from 'zustand';
import type { LogEntry, LogLevel, PreviewStatus } from '@/types';

const MAX_LOG_ENTRIES = 500;

interface RuntimeState {
  status: PreviewStatus;
  revision: number;
  logs: LogEntry[];
  restartNonce: number;
  lastError: string | null;
  lastWarning: string | null;
  setStatus: (status: PreviewStatus) => void;
  setRevision: (revision: number) => void;
  beginRun: (revision: number, options: { preserveLogs: boolean }) => void;
  addLog: (entry: LogEntry) => void;
  addSystemLog: (message: string, level?: LogLevel) => void;
  clearLogs: () => void;
  requestRestart: () => void;
  setLastError: (message: string | null) => void;
  setLastWarning: (message: string | null) => void;
}

function systemEntry(message: string, level: LogLevel = 'system'): LogEntry {
  return {
    id: `sys-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    level,
    args: [{ text: message }],
    timestamp: Date.now(),
    origin: 'system',
  };
}

export const useRuntimeStore = create<RuntimeState>()((set) => ({
  status: 'starting',
  revision: 0,
  logs: [],
  restartNonce: 0,
  lastError: null,
  lastWarning: null,

  setStatus: (status) => set({ status }),
  setRevision: (revision) => set({ revision }),

  beginRun: (revision, options) =>
    set((state) => {
      const logs = options.preserveLogs
        ? [...state.logs, systemEntry(`Preview reloaded (revision ${revision}).`)]
        : [systemEntry('Preview started.')];
      return {
        revision,
        logs: logs.slice(-MAX_LOG_ENTRIES),
        status: 'updating',
        lastError: null,
        lastWarning: null,
      };
    }),

  addLog: (entry) =>
    set((state) => {
      if (entry.level === 'warn' && entry.origin === 'system') {
        const text = entry.args.map((a) => a.text).join(' ');
        const matchIndex = state.logs.findIndex(
          (item) =>
            item.level === 'warn' &&
            item.origin === 'system' &&
            item.args.map((a) => a.text).join(' ') === text &&
            (item.stack ?? '') === (entry.stack ?? ''),
        );
        if (matchIndex !== -1) {
          const updated = [...state.logs];
          const existing = updated[matchIndex];
          updated[matchIndex] = {
            ...existing,
            timestamp: entry.timestamp,
            repeatCount: (existing.repeatCount ?? 1) + 1,
          };
          return { logs: updated };
        }
      }
      return { logs: [...state.logs, entry].slice(-MAX_LOG_ENTRIES) };
    }),

  addSystemLog: (message, level = 'system') =>
    set((state) => {
      if (level === 'warn') {
        const matchIndex = state.logs.findIndex(
          (item) =>
            item.level === 'warn' &&
            item.origin === 'system' &&
            item.args.length === 1 &&
            item.args[0]?.text === message &&
            !item.stack,
        );
        if (matchIndex !== -1) {
          const updated = [...state.logs];
          const existing = updated[matchIndex];
          updated[matchIndex] = {
            ...existing,
            timestamp: Date.now(),
            repeatCount: (existing.repeatCount ?? 1) + 1,
          };
          return { logs: updated };
        }
      }
      return { logs: [...state.logs, systemEntry(message, level)].slice(-MAX_LOG_ENTRIES) };
    }),

  clearLogs: () => set({ logs: [] }),

  requestRestart: () => set((state) => ({ restartNonce: state.restartNonce + 1 })),

  setLastError: (lastError) => set({ lastError }),
  setLastWarning: (lastWarning) => set({ lastWarning }),
}));
