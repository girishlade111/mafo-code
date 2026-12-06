// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildMigratedProjectRecord,
  WORKSPACE_SCHEMA_VERSION,
} from '@/services/storage/db';
import {
  classifyStorageError,
  describeStorageError,
} from '@/services/storage/workspace-repository';
import {
  resetWorkspaceRuntimeGuards,
  useWorkspaceStore,
} from '@/stores/workspace-store';

describe('IndexedDB v3 migration and storage error classification', () => {
  it('migrates v2 workspace records to v3 ProjectRecord without losing files or empty workspaces', () => {
    const migrated = buildMigratedProjectRecord({
      id: 'default',
      schemaVersion: 2,
      updatedAt: 5000,
      files: [
        {
          id: 'f1',
          name: 'about.html',
          path: 'pages/about.html',
          language: 'html',
          content: '<h1>About</h1>',
          revision: 3,
          createdAt: 2000,
          updatedAt: 5000,
        },
      ],
    });
    expect(migrated.id).toBe('default');
    expect(migrated.schemaVersion).toBe(WORKSPACE_SCHEMA_VERSION);
    expect(migrated.fileCount).toBe(1);
    expect(migrated.createdAt).toBe(2000);
    expect(migrated.estimatedByteSize).toBe(14);

    const emptyMigrated = buildMigratedProjectRecord({
      id: 'default',
      schemaVersion: 2,
      updatedAt: 7000,
      files: [],
    });
    expect(emptyMigrated.fileCount).toBe(0);
    expect(emptyMigrated.estimatedByteSize).toBe(0);
  });

  it('distinguishes QuotaExceededError, SecurityError, VersionError, and InvalidStateError', () => {
    const quota = new DOMException('Quota exceeded', 'QuotaExceededError');
    const security = new DOMException(
      "Failed to execute 'open' on 'IDBFactory': access to the Indexed Database API is denied in this context.",
      'SecurityError',
    );
    const version = new DOMException('Version mismatch', 'VersionError');
    const invalid = new DOMException('Closing', 'InvalidStateError');

    expect(classifyStorageError(quota)).toBe('quota');
    expect(classifyStorageError(security)).toBe('security');
    expect(classifyStorageError(version)).toBe('version');
    expect(classifyStorageError(invalid)).toBe('unavailable');
    expect(describeStorageError(security)).not.toMatch(/quota/i);
    expect(describeStorageError(quota)).toMatch(/quota/i);
  });
});

describe('multi-project navigation, editor separation, and deletion guards', () => {
  beforeEach(async () => {
    resetWorkspaceRuntimeGuards();
    await useWorkspaceStore.getState().resetWorkspace();
  });

  it('keeps editor tab state separate from preview navigation and supports back/forward/home', () => {
    const store = useWorkspaceStore.getState();
    const work = store.createFile('work.html', '<h1>Work</h1>');
    const css = store.createFile('assets/style.css', 'body {}');
    const index = store.getFileByPath('index.html')!;

    // Selecting CSS file preserves active website page.
    store.setActiveWebsitePage(index.id);
    store.selectFile(css.id);
    expect(useWorkspaceStore.getState().workspace.activeWebsitePageId).toBe(index.id);
    expect(useWorkspaceStore.getState().workspace.activeFileId).toBe(css.id);

    // Navigating preview to work.html does not overwrite the active CSS editor tab.
    const nav = useWorkspaceStore.getState().navigatePreview('work.html');
    expect(nav).toEqual({ status: 'navigated', path: 'work.html' });
    expect(useWorkspaceStore.getState().workspace.activeWebsitePageId).toBe(work.id);
    expect(useWorkspaceStore.getState().workspace.activeFileId).toBe(css.id);

    // Back / Forward / Home work cleanly.
    expect(useWorkspaceStore.getState().navigateBack()).toBe(true);
    expect(useWorkspaceStore.getState().workspace.activeWebsitePageId).toBe(index.id);
    expect(useWorkspaceStore.getState().navigateForward()).toBe(true);
    expect(useWorkspaceStore.getState().workspace.activeWebsitePageId).toBe(work.id);
    expect(useWorkspaceStore.getState().navigateHome()).toBe(true);
    expect(useWorkspaceStore.getState().workspace.activeWebsitePageId).toBe(index.id);
  });

  it('records missing pages without leaving the virtual project and prevents deleted-project save resurrection', async () => {
    const store = useWorkspaceStore.getState();
    const missing = store.navigatePreview('nonexistent.html');
    expect(missing).toEqual({ status: 'missing', path: 'nonexistent.html' });
    expect(useWorkspaceStore.getState().missingPageState).toEqual({
      requestedPath: 'nonexistent.html',
      fromPath: 'index.html',
    });

    const activeId = useWorkspaceStore.getState().workspace.id;
    await useWorkspaceStore.getState().deleteProject(activeId);
    expect(useWorkspaceStore.getState().activeProject).toBeNull();
    // Attempted late save for the deleted project must be ignored.
    const lateSave = await useWorkspaceStore
      .getState()
      .saveNow({ explicit: true, projectId: activeId });
    expect(lateSave).toBe(false);
  });
});
