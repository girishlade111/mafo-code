import { describe, expect, it, beforeEach } from 'vitest';
import {
  handleRemoteTabMessage,
  resetWorkspaceRuntimeGuards,
  useWorkspaceStore,
} from '@/stores/workspace-store';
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
});
