import { create } from 'zustand';

export interface FileSnapshot {
  id: string;
  content: string;
  savedAt: number;
  byteSize: number;
}

interface HistoryState {
  /** Snapshots per file id, newest first. */
  snapshots: Record<string, FileSnapshot[]>;
  recordSnapshot: (fileId: string, content: string, savedAt?: number) => void;
  restoreSnapshot: (fileId: string, snapshotId: string) => string | null;
  clearFile: (fileId: string) => void;
  clearAll: () => void;
}

const STORAGE_KEY = 'code-compiler:history:v1';
const MAX_SNAPSHOTS_PER_FILE = 20;
const MAX_SNAPSHOT_BYTES = 120_000;

function loadSnapshots(): Record<string, FileSnapshot[]> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const result: Record<string, FileSnapshot[]> = {};
    for (const [fileId, list] of Object.entries(parsed as Record<string, unknown>)) {
      if (!Array.isArray(list)) continue;
      const valid = list.filter(
        (item): item is FileSnapshot =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as FileSnapshot).id === 'string' &&
          typeof (item as FileSnapshot).content === 'string' &&
          typeof (item as FileSnapshot).savedAt === 'number',
      );
      if (valid.length > 0) result[fileId] = valid.slice(0, MAX_SNAPSHOTS_PER_FILE);
    }
    return result;
  } catch {
    return {};
  }
}

function persistSnapshots(snapshots: Record<string, FileSnapshot[]>): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshots));
  } catch {
    // Storage full or unavailable: history stays in memory for this session.
  }
}

function snapshotId(): string {
  return `snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const useHistoryStore = create<HistoryState>()((set, get) => ({
  snapshots: loadSnapshots(),

  recordSnapshot: (fileId, content, savedAt = Date.now()) => {
    const byteSize = content.length;
    if (byteSize > MAX_SNAPSHOT_BYTES) return;
    const existing = get().snapshots[fileId] ?? [];
    // Skip when the newest snapshot already holds this exact content.
    if (existing[0]?.content === content) return;
    const next = [
      { id: snapshotId(), content, savedAt, byteSize },
      ...existing,
    ].slice(0, MAX_SNAPSHOTS_PER_FILE);
    const snapshots = { ...get().snapshots, [fileId]: next };
    set({ snapshots });
    persistSnapshots(snapshots);
  },

  restoreSnapshot: (fileId, snapshotIdToRestore) => {
    const list = get().snapshots[fileId] ?? [];
    const found = list.find((item) => item.id === snapshotIdToRestore);
    return found ? found.content : null;
  },

  clearFile: (fileId) => {
    const snapshots = { ...get().snapshots };
    delete snapshots[fileId];
    set({ snapshots });
    persistSnapshots(snapshots);
  },

  clearAll: () => {
    set({ snapshots: {} });
    persistSnapshots({});
  },
}));
