import { describe, expect, it, beforeEach } from 'vitest';
import {
  handleRemoteTabMessage,
  resetWorkspaceRuntimeGuards,
  useWorkspaceStore,
} from '@/stores/workspace-store';
import { ProjectStorageConflictError } from '@/services/storage/workspace-repository';
import {
  applyMemoryAssetMutations,
  buildDuplicatedProjectAssetRecords,
  deleteProjectAssets,
} from '@/services/storage/asset-repository';
import { createProjectZip } from '@/services/archive/zip-export';
import { useRuntimeStore } from '@/stores/runtime-store';
import {
  selectErrorCount,
  selectWarningCount,
  useDiagnosticsStore,
} from '@/stores/diagnostics-store';

describe('Phase 03E hardening: multi-tab sync, warning deduplication, diagnostics', () => {
  beforeEach(async () => {
    resetWorkspaceRuntimeGuards();
    await useWorkspaceStore.getState().resetWorkspace();
    useRuntimeStore.getState().clearLogs();
    useDiagnosticsStore.getState().setStaticProblems([]);
    useDiagnosticsStore.getState().clearRuntimeProblems();
    useDiagnosticsStore.getState().clearMarkdownProblems();
  });

  it('prevents autosave resurrection and preserves in-memory edits when active project is deleted in another tab', async () => {
    const state = useWorkspaceStore.getState();
    const projectId = state.activeProject?.id ?? state.workspace.id;
    expect(projectId).toBeTruthy();

    // Edit a file in Tab A
    const firstFileId = state.workspace.fileOrder[0];
    state.setFileContent(firstFileId, '<h1>Preserved In Memory</h1>');

    // Simulate Tab B deleting the same project via BroadcastChannel handler
    handleRemoteTabMessage({
      type: 'project-deleted',
      projectId,
      senderId: 'tab-remote',
    });

    const afterDelete = useWorkspaceStore.getState();
    expect(afterDelete.persistenceEnabled).toBe(false);
    expect(afterDelete.saveStatus).toBe('error');
    expect(afterDelete.workspace.files[firstFileId].content).toBe('<h1>Preserved In Memory</h1>');

    // Delayed autosave / saveNow must NOT resurrect the deleted project
    const saved = await afterDelete.saveNow({ explicit: true, projectId });
    expect(saved).toBe(false);
  });

  it('handles all-projects-deleted broadcast safely without losing in-memory source', () => {
    const state = useWorkspaceStore.getState();
    const firstFileId = state.workspace.fileOrder[0];
    state.setFileContent(firstFileId, '<p>Keep me</p>');

    handleRemoteTabMessage({ type: 'all-projects-deleted', senderId: 'tab-remote' });

    const updated = useWorkspaceStore.getState();
    expect(updated.projects).toHaveLength(0);
    expect(updated.persistenceEnabled).toBe(false);
    expect(updated.saveStatus).toBe('error');
    expect(updated.workspace.files[firstFileId].content).toBe('<p>Keep me</p>');
  });

  it('deduplicates repeated identical system warnings with occurrence counts while preserving user errors', () => {
    const runtime = useRuntimeStore.getState();
    runtime.addSystemLog('Repeated compatibility warning', 'warn');
    runtime.addSystemLog('Repeated compatibility warning', 'warn');
    runtime.addSystemLog('Repeated compatibility warning', 'warn');
    runtime.addLog({
      id: 'u1',
      level: 'error',
      args: [{ text: 'Uncaught ReferenceError: x is not defined' }],
      timestamp: Date.now(),
      origin: 'user',
    });
    runtime.addLog({
      id: 'u2',
      level: 'error',
      args: [{ text: 'Uncaught ReferenceError: x is not defined' }],
      timestamp: Date.now(),
      origin: 'user',
    });

    const logs = useRuntimeStore.getState().logs;
    const warnings = logs.filter((l) => l.level === 'warn');
    const errors = logs.filter((l) => l.level === 'error');
    expect(warnings).toHaveLength(1);
    expect(warnings[0].repeatCount).toBe(3);
    expect(errors).toHaveLength(2);
  });

  it('counts static, runtime, and Markdown problems accurately in diagnostic selectors', () => {
    const diag = useDiagnosticsStore.getState();
    diag.setStaticProblems([
      { id: 's1', severity: 'error', origin: 'language', sourceLabel: 'JSON', file: 'f1', message: 'Bad JSON' },
    ]);
    diag.addRuntimeProblem({
      id: 'r1',
      severity: 'warning',
      origin: 'runtime',
      sourceCategory: 'browser-extension',
      sourceLabel: 'Extension',
      file: null,
      message: 'Ext warning',
    });
    diag.setMarkdownProblems([
      {
        id: 'm1',
        severity: 'warning',
        origin: 'resource',
        sourceCategory: 'markdown-resource',
        sourceLabel: 'Markdown',
        file: 'f2',
        message: 'Missing image',
      },
    ]);

    const current = useDiagnosticsStore.getState();
    expect(selectErrorCount(current)).toBe(1);
    expect(selectWarningCount(current)).toBe(2);
  });

  it('sets stale conflict without overwriting when remote project-saved arrives during unsaved local edits', () => {
    const initial = useWorkspaceStore.getState();
    const projectId = initial.activeProject?.id ?? initial.workspace.id;
    const fileId = initial.workspace.fileOrder[0];

    useWorkspaceStore.setState({ lastSavedAt: 1000 });
    initial.setFileContent(fileId, '<h1>Unsaved Tab B Edit</h1>');

    handleRemoteTabMessage({
      type: 'project-saved',
      projectId,
      updatedAt: Date.now() + 5000,
      senderId: 'tab-other',
    });

    const after = useWorkspaceStore.getState();
    expect(after.saveConflict?.kind).toBe('stale');
    expect(after.workspace.files[fileId].content).toBe('<h1>Unsaved Tab B Edit</h1>');

    after.dismissSaveConflict();
    expect(useWorkspaceStore.getState().saveConflict).toBeNull();
  });

  it('bounds navigationHistory to 200 entries during rapid navigation bursts', () => {
    const store = useWorkspaceStore.getState();
    const second = store.createFile('about.html', '<h1>About</h1>');
    for (let i = 0; i < 240; i += 1) {
      useWorkspaceStore.getState().navigatePreview(i % 2 === 0 ? 'about.html' : 'index.html');
    }
    const finalState = useWorkspaceStore.getState();
    expect(finalState.navigationHistory.length).toBeLessThanOrEqual(200);
    expect(finalState.navigationIndex).toBe(finalState.navigationHistory.length - 1);
    expect(second.path).toBe('about.html');
  });

  it('rejects asset additions on remotely deleted projects and preserves recoverable blobs in ZIP export', async () => {
    const store = useWorkspaceStore.getState();
    const projectId = store.activeProject?.id ?? store.workspace.id;
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const added = await store.addAssets([
      {
        path: 'assets/images/logo.png',
        name: 'logo.png',
        category: 'image',
        mimeType: 'image/png',
        byteSize: pngBytes.byteLength,
        blob: new Blob([pngBytes], { type: 'image/png' }),
      },
    ]);
    expect(added.added).toBe(1);

    handleRemoteTabMessage({ type: 'project-deleted', projectId, senderId: 'tab-remote' });

    await expect(
      useWorkspaceStore.getState().addAssets([
        {
          path: 'assets/images/late.png',
          name: 'late.png',
          category: 'image',
          mimeType: 'image/png',
          byteSize: pngBytes.byteLength,
          blob: new Blob([pngBytes], { type: 'image/png' }),
        },
      ]),
    ).rejects.toBeInstanceOf(ProjectStorageConflictError);

    const after = useWorkspaceStore.getState();
    expect(Object.values(after.assets).some((a) => a.path === 'assets/images/logo.png')).toBe(true);
    expect(Object.values(after.assets).some((a) => a.path === 'assets/images/late.png')).toBe(false);

    const zipBlob = await createProjectZip(after.workspace, Object.values(after.assets));
    expect(zipBlob.size).toBeGreaterThan(0);
  });

  it('blocks stale asset operations when a save conflict is active', async () => {
    const store = useWorkspaceStore.getState();
    const projectId = store.activeProject?.id ?? store.workspace.id;
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    await store.addAssets([
      {
        path: 'assets/images/banner.png',
        name: 'banner.png',
        category: 'image',
        mimeType: 'image/png',
        byteSize: pngBytes.byteLength,
        blob: new Blob([pngBytes], { type: 'image/png' }),
      },
    ]);
    const asset = Object.values(useWorkspaceStore.getState().assets)[0];
    expect(asset).toBeTruthy();

    useWorkspaceStore.setState({ lastSavedAt: 1000 });
    store.setFileContent(store.workspace.fileOrder[0], '<h1>Dirty</h1>');
    handleRemoteTabMessage({
      type: 'project-saved',
      projectId,
      updatedAt: Date.now() + 5000,
      senderId: 'tab-remote',
    });

    await expect(useWorkspaceStore.getState().deleteAsset(asset.id)).rejects.toBeInstanceOf(
      ProjectStorageConflictError,
    );
    expect(useWorkspaceStore.getState().assets[asset.id]).toBeTruthy();
  });

  it('keeps duplicated memory asset records isolated across projects', async () => {
    const store = useWorkspaceStore.getState();
    const projectId = store.activeProject?.id ?? store.workspace.id;
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    await store.addAssets([
      {
        path: 'assets/images/source.png',
        name: 'source.png',
        category: 'image',
        mimeType: 'image/png',
        byteSize: pngBytes.byteLength,
        blob: new Blob([pngBytes], { type: 'image/png' }),
      },
    ]);
    const original = Object.values(useWorkspaceStore.getState().assets)[0];
    const cloned = await buildDuplicatedProjectAssetRecords(projectId, 'proj-clone-1', 12345);
    expect(cloned).toHaveLength(1);
    expect(cloned[0].id).not.toBe(original.id);
    expect(cloned[0].projectId).toBe('proj-clone-1');
    expect(cloned[0].path).toBe('assets/images/source.png');

    applyMemoryAssetMutations({ projectId: 'proj-clone-1', put: cloned });
    await deleteProjectAssets(projectId);
    expect(await buildDuplicatedProjectAssetRecords('proj-clone-1', 'proj-clone-2')).toHaveLength(1);
    await deleteProjectAssets('proj-clone-1');
  });
});
