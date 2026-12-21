// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { resetWorkspaceRuntimeGuards, useWorkspaceStore } from '@/stores/workspace-store';

describe('workspace file operations', () => {
  beforeEach(() => {
    resetWorkspaceRuntimeGuards();
    const store = useWorkspaceStore.getState();
    const ws = store.workspace;
    // Ensure a known three-file baseline for each test.
    if (ws.fileOrder.length === 0) {
      store.createFile('index.html', '<h1>x</h1>');
      store.createFile('style.css', 'body{}');
      store.createFile('script.js', 'console.log(1)');
    }
  });

  it('restores a deleted file at its original position with undoDeleteFile', () => {
    const store = useWorkspaceStore.getState();
    const order = [...store.workspace.fileOrder];
    const targetId = order[1];
    const targetPath = store.workspace.files[targetId].path;

    expect(store.deleteFile(targetId)).toBe(true);
    expect(useWorkspaceStore.getState().workspace.files[targetId]).toBeUndefined();
    expect(useWorkspaceStore.getState().lastDeletedFile?.file.path).toBe(targetPath);

    const restored = useWorkspaceStore.getState().undoDeleteFile();
    expect(restored).toBe(true);
    const after = useWorkspaceStore.getState();
    expect(after.workspace.files[targetId]).toBeDefined();
    expect(after.workspace.fileOrder[1]).toBe(targetId);
    expect(after.lastDeletedFile).toBeNull();
  });

  it('returns false when there is nothing to undo', () => {
    useWorkspaceStore.getState().clearLastDeletedFile();
    expect(useWorkspaceStore.getState().undoDeleteFile()).toBe(false);
  });

  it('reorders files with moveFile', () => {
    const store = useWorkspaceStore.getState();
    const order = [...store.workspace.fileOrder];
    const first = order[0];
    const moved = store.moveFile(first, 2);
    expect(moved).toBe(true);
    expect(useWorkspaceStore.getState().workspace.fileOrder[2]).toBe(first);
  });

  it('ignores a move to the same index', () => {
    const store = useWorkspaceStore.getState();
    const first = store.workspace.fileOrder[0];
    expect(store.moveFile(first, 0)).toBe(false);
  });
});
