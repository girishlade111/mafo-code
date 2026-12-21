import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { SplitHandle } from '@/components/SplitHandle';
import { StatusBar } from '@/components/StatusBar';
import { Toasts } from '@/components/Toasts';
import { Topbar } from '@/components/Topbar';
import { Dialog } from '@/components/Dialog';
import { EditorPane } from '@/features/editor/EditorPane';
import { DeveloperPanel } from '@/features/panel/DeveloperPanel';
import { PreviewPanel } from '@/features/preview/PreviewPanel';
import { useAutosave } from '@/hooks/useAutosave';
import { useTheme } from '@/hooks/useTheme';
import { exportProjectZip } from '@/services/archive/zip-export';
import { exportStandaloneHtml } from '@/services/archive/html-export';
import { useRuntimeStore } from '@/stores/runtime-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { notify } from '@/stores/notification-store';
import type { PaletteCommand } from '@/features/palette/CommandPalette';

const ImportDialog = lazy(() =>
  import('@/features/archive/ImportDialog').then((m) => ({ default: m.ImportDialog })),
);
const AssetsDialog = lazy(() =>
  import('@/features/assets/AssetsDialog').then((m) => ({ default: m.AssetsDialog })),
);
const NewProjectDialog = lazy(() =>
  import('@/features/projects/NewProjectDialog').then((m) => ({ default: m.NewProjectDialog })),
);
const ProjectsDialog = lazy(() =>
  import('@/features/projects/ProjectsDialog').then((m) => ({ default: m.ProjectsDialog })),
);
const SettingsDialog = lazy(() =>
  import('@/features/settings/SettingsDialog').then((m) => ({ default: m.SettingsDialog })),
);
const ShortcutsDialog = lazy(() =>
  import('@/features/settings/ShortcutsDialog').then((m) => ({ default: m.ShortcutsDialog })),
);
const GlobalSearchDialog = lazy(() =>
  import('@/features/search/GlobalSearchDialog').then((m) => ({ default: m.GlobalSearchDialog })),
);
const CommandPalette = lazy(() =>
  import('@/features/palette/CommandPalette').then((m) => ({ default: m.CommandPalette })),
);
const QuickOpenDialog = lazy(() =>
  import('@/features/search/QuickOpenDialog').then((m) => ({ default: m.QuickOpenDialog })),
);

const PANEL_MIN = 120;
const PANEL_MAX = 520;

type DialogName =
  | 'new-project'
  | 'projects'
  | 'assets'
  | 'settings'
  | 'shortcuts'
  | 'import'
  | 'reset'
  | 'search'
  | null;

export function App() {
  useTheme();
  useAutosave();

  const hydrated = useWorkspaceStore((state) => state.hydrated);
  const hydrate = useWorkspaceStore((state) => state.hydrate);
  const resetWorkspace = useWorkspaceStore((state) => state.resetWorkspace);
  const persistenceEnabled = useWorkspaceStore((state) => state.persistenceEnabled);
  const saveError = useWorkspaceStore((state) => state.saveError);
  const saveConflict = useWorkspaceStore((state) => state.saveConflict);
  const dismissSaveConflict = useWorkspaceStore((state) => state.dismissSaveConflict);
  const saveAsNewProject = useWorkspaceStore((state) => state.saveAsNewProject);
  const reloadActiveProjectFromStorage = useWorkspaceStore(
    (state) => state.reloadActiveProjectFromStorage,
  );
  const overwriteProjectConflict = useWorkspaceStore((state) => state.overwriteProjectConflict);

  const splitRatio = useSettingsStore((state) => state.splitRatio);
  const panelHeight = useSettingsStore((state) => state.panelHeight);
  const panelOpen = useSettingsStore((state) => state.panelOpen);
  const previewOpen = useSettingsStore((state) => state.previewOpen);
  const mobileView = useSettingsStore((state) => state.mobileView);
  const update = useSettingsStore((state) => state.update);
  const requestRestart = useRuntimeStore((state) => state.requestRestart);

  const [dialog, setDialog] = useState<DialogName>(null);
  const [resetting, setResetting] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const closeDialog = useCallback(() => setDialog(null), []);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hydrated || persistenceEnabled) return;
    notify(
      'warning',
      saveError ??
        'Local storage is unavailable. Changes will be lost when this tab closes. Export a ZIP to keep your work.',
    );
  }, [hydrated, persistenceEnabled, saveError]);

  useEffect(() => {
    const flush = () => {
      const ws = useWorkspaceStore.getState();
      if (ws.persistenceEnabled && ws.activeProject) {
        void ws.saveNow({ projectId: ws.activeProject.id });
      }
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
    };
  }, []);

  // Warn before leaving when there are edits the autosave has not flushed yet.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      const ws = useWorkspaceStore.getState();
      if (ws.saveStatus === 'saving' || ws.saveStatus === 'error') {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  const runPreview = useCallback(() => {
    requestRestart();
  }, [requestRestart]);

  const workspace = useWorkspaceStore((state) => state.workspace);
  const orderedFiles = useMemo(
    () =>
      workspace.fileOrder
        .map((id) => workspace.files[id])
        .filter((file): file is NonNullable<typeof file> => Boolean(file)),
    [workspace],
  );

  const paletteCommands = useMemo<PaletteCommand[]>(() => {
    const ws = useWorkspaceStore.getState();
    const settings = useSettingsStore.getState();
    const commands: PaletteCommand[] = [
      {
        id: 'save',
        label: 'Save project',
        hint: 'Ctrl+S',
        group: 'Project',
        keywords: 'write persist',
        run: () => {
          const state = useWorkspaceStore.getState();
          if (!state.activeProject) return;
          void state
            .saveNow({ explicit: true })
            .then((ok) =>
              notify(
                ok ? 'success' : 'warning',
                ok ? 'Project saved locally.' : 'Could not save the project.',
              ),
            );
        },
      },
      {
        id: 'run',
        label: 'Reload preview',
        hint: 'Ctrl+Enter',
        group: 'Preview',
        keywords: 'run refresh restart',
        run: () => requestRestart(),
      },
      {
        id: 'new-project',
        label: 'New project…',
        group: 'Project',
        keywords: 'create start',
        run: () => setDialog('new-project'),
      },
      {
        id: 'open-projects',
        label: 'Open project…',
        group: 'Project',
        keywords: 'switch recent manage',
        run: () => setDialog('projects'),
      },
      {
        id: 'import',
        label: 'Import project…',
        group: 'Project',
        keywords: 'zip folder upload',
        run: () => setDialog('import'),
      },
      {
        id: 'export',
        label: 'Export ZIP',
        group: 'Project',
        keywords: 'download backup archive',
        run: () => {
          const state = useWorkspaceStore.getState();
          void exportProjectZip(state.workspace, Object.values(state.assets), state.activeProject?.name)
            .then((filename) => notify('success', `Download started: ${filename}.`))
            .catch(() => notify('error', 'The ZIP export failed. Try again.'));
        },
      },
      {
        id: 'export-html',
        label: 'Export single HTML file',
        group: 'Project',
        keywords: 'download standalone inline share',
        run: () => {
          const state = useWorkspaceStore.getState();
          void exportStandaloneHtml(state.workspace, state.assets, state.activeProject?.name)
            .then(({ filename, missing }) =>
              notify(
                missing.length > 0 ? 'warning' : 'success',
                missing.length > 0
                  ? `Download started: ${filename}. ${missing.length} asset${missing.length === 1 ? '' : 's'} could not be inlined.`
                  : `Download started: ${filename}.`,
              ),
            )
            .catch(() => notify('error', 'The single-file HTML export failed. Try again.'));
        },
      },
      {
        id: 'assets',
        label: 'Project assets…',
        group: 'Project',
        keywords: 'images fonts media',
        run: () => setDialog('assets'),
      },
      {
        id: 'search',
        label: 'Search in project…',
        hint: 'Ctrl+Shift+F',
        group: 'Navigate',
        keywords: 'find grep files text',
        run: () => setDialog('search'),
      },
      {
        id: 'settings',
        label: 'Open settings',
        hint: 'Ctrl+,',
        group: 'View',
        keywords: 'preferences options',
        run: () => setDialog('settings'),
      },
      {
        id: 'shortcuts',
        label: 'Keyboard shortcuts',
        group: 'View',
        keywords: 'keys help',
        run: () => setDialog('shortcuts'),
      },
      {
        id: 'toggle-panel',
        label: 'Toggle developer panel',
        hint: 'Ctrl+`',
        group: 'View',
        keywords: 'console problems terminal',
        run: () => {
          const state = useSettingsStore.getState();
          state.update({ panelOpen: !state.panelOpen });
        },
      },
      {
        id: 'toggle-preview',
        label: 'Toggle preview pane',
        hint: 'Ctrl+B',
        group: 'View',
        keywords: 'split layout',
        run: () => {
          const state = useSettingsStore.getState();
          state.update({ previewOpen: !state.previewOpen });
        },
      },
      {
        id: 'toggle-theme',
        label: `Switch to ${settings.theme === 'dark' ? 'light' : 'dark'} theme`,
        group: 'View',
        keywords: 'dark light appearance',
        run: () => {
          const state = useSettingsStore.getState();
          state.update({ theme: state.theme === 'dark' ? 'light' : 'dark' });
        },
      },
      {
        id: 'reset-project',
        label: 'Reset current project…',
        group: 'Project',
        keywords: 'starter template clear',
        run: () => setDialog('reset'),
      },
    ];

    for (const file of ws.workspace.fileOrder) {
      const fileMeta = ws.workspace.files[file];
      if (!fileMeta) continue;
      commands.push({
        id: `open-file:${fileMeta.id}`,
        label: `Open ${fileMeta.path}`,
        group: 'Files',
        keywords: `file tab ${fileMeta.path}`,
        run: () => {
          const state = useWorkspaceStore.getState();
          state.selectFile(fileMeta.id);
          useSettingsStore.getState().update({ activeFile: fileMeta.id });
        },
      });
    }

    return commands;
  }, [requestRestart]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();

      if (key === 's' && event.shiftKey) {
        event.preventDefault();
        setDialog('search');
        return;
      }
      if (key === 'p' && event.shiftKey) {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      if (key === 'p' && !event.shiftKey) {
        event.preventDefault();
        setQuickOpen((open) => !open);
        return;
      }
      if (key === 's') {
        event.preventDefault();
        const ws = useWorkspaceStore.getState();
        if (!ws.activeProject) return;
        void ws
          .saveNow({ explicit: true })
          .then((ok) =>
            notify(ok ? 'success' : 'warning', ok ? 'Project saved locally.' : 'Could not save the project.'),
          );
        return;
      }
      if (key === 'enter') {
        event.preventDefault();
        runPreview();
        return;
      }
      if (event.key === '`') {
        event.preventDefault();
        const state = useSettingsStore.getState();
        state.update({ panelOpen: !state.panelOpen });
        return;
      }
      if (key === ',') {
        event.preventDefault();
        setDialog((current) => (current === 'settings' ? null : 'settings'));
        return;
      }
      if (key === 'b') {
        event.preventDefault();
        const state = useSettingsStore.getState();
        state.update({ previewOpen: !state.previewOpen });
        return;
      }
      if (key === 'j') {
        event.preventDefault();
        const state = useSettingsStore.getState();
        state.update({ panelOpen: !state.panelOpen });
        return;
      }
      if (event.key === 'Tab') {
        const wsState = useWorkspaceStore.getState();
        const order = wsState.workspace.fileOrder.filter(
          (id) => wsState.workspace.files[id],
        );
        if (order.length < 2) return;
        event.preventDefault();
        const currentIndex = order.indexOf(wsState.workspace.activeFileId ?? '');
        const base = currentIndex === -1 ? 0 : currentIndex;
        const delta = event.shiftKey ? -1 : 1;
        const nextId = order[(base + delta + order.length) % order.length];
        if (!nextId) return;
        wsState.selectFile(nextId);
        update({ activeFile: nextId });
        return;
      }
      if (!event.shiftKey && /^[1-9]$/.test(event.key)) {
        const wsState = useWorkspaceStore.getState();
        const targetId = wsState.workspace.fileOrder[Number(event.key) - 1];
        if (!targetId || !wsState.workspace.files[targetId]) return;
        event.preventDefault();
        wsState.selectFile(targetId);
        update({ activeFile: targetId });
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [runPreview, update]);

  const confirmReset = async () => {
    if (resetting) return;
    setResetting(true);
    await resetWorkspace();
    setResetting(false);
    setDialog(null);
    runPreview();
    notify('success', 'Current project reset to the starter template.');
  };

  if (!hydrated) {
    return (
      <div className="app-boot" role="status" aria-live="polite">
        <span className="app-boot__spinner" aria-hidden="true" />
        Loading workspace…
      </div>
    );
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#workspace-main">
        Skip to workspace
      </a>
      <Topbar
        onNewProject={() => setDialog('new-project')}
        onOpenProjects={() => setDialog('projects')}
        onOpenAssets={() => setDialog('assets')}
        onOpenSettings={() => setDialog('settings')}
        onOpenShortcuts={() => setDialog('shortcuts')}
        onOpenImport={() => setDialog('import')}
        onRequestReset={() => setDialog('reset')}
      />

      {saveConflict ? (
        <div className="conflict-banner" role="alert" data-testid="save-conflict-banner">
          <div className="conflict-banner__message">
            <AlertTriangle size={14} strokeWidth={2} className="conflict-banner__icon" aria-hidden="true" />
            <span>{saveConflict.message}</span>
          </div>
          <div className="conflict-banner__actions">
            <button
              type="button"
              className="ui-button ui-button--bordered ui-button--small"
              onClick={() => {
                const ws = useWorkspaceStore.getState();
                void exportProjectZip(
                  ws.workspace,
                  Object.values(ws.assets),
                  saveConflict.projectName,
                )
                  .then((filename) => notify('success', `Exported ${filename}.`))
                  .catch((error) =>
                    notify(
                      'error',
                      error instanceof Error ? error.message : 'ZIP export failed.',
                    ),
                  );
              }}
            >
              Export ZIP
            </button>
            <button
              type="button"
              className="ui-button ui-button--bordered ui-button--small"
              onClick={() => {
                void saveAsNewProject().then((res) => {
                  if (res.ok) notify('success', 'Saved workspace as a new project.');
                  else notify('error', res.error ?? 'Could not save as a new project.');
                });
              }}
            >
              Save as new project
            </button>
            {saveConflict.kind === 'stale' ? (
              <>
                <button
                  type="button"
                  className="ui-button ui-button--bordered ui-button--small"
                  onClick={() => {
                    void reloadActiveProjectFromStorage().then((res) => {
                      if (res.ok) notify('info', 'Reloaded latest project from local storage.');
                      else notify('error', res.error ?? 'Could not reload project.');
                    });
                  }}
                >
                  Reload latest
                </button>
                <button
                  type="button"
                  className="ui-button ui-button--danger ui-button--bordered ui-button--small"
                  onClick={() => {
                    void overwriteProjectConflict().then((ok) => {
                      if (ok) notify('success', 'Saved local changes over previous version.');
                    });
                  }}
                >
                  Overwrite saved
                </button>
              </>
            ) : null}
            <button
              type="button"
              className="ui-button ui-button--small"
              onClick={dismissSaveConflict}
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : null}

      <main id="workspace-main" className="workspace" tabIndex={-1}>
        <div
          className="editor-column"
          data-visible={!previewOpen || mobileView === 'editor'}
          style={{
            width: previewOpen ? `${splitRatio * 100}%` : '100%',
            flex: previewOpen ? undefined : '1 1 auto',
          }}
        >
          <EditorPane
            onNewProject={() => setDialog('new-project')}
            onOpenImport={() => setDialog('import')}
          />
        </div>
        {previewOpen && (
          <>
            <SplitHandle
              orientation="vertical"
              value={splitRatio}
              min={0.25}
              max={0.75}
              label="Resize editor and preview"
              onChange={(value) => update({ splitRatio: value })}
            />
            <div className="preview-column" data-visible={mobileView === 'preview'}>
              <PreviewPanel />
            </div>
          </>
        )}
      </main>

      {panelOpen ? (
        <>
          <SplitHandle
            orientation="horizontal"
            value={panelHeight}
            min={PANEL_MIN}
            max={PANEL_MAX}
            label="Resize developer panel"
            onChange={(value) => update({ panelHeight: value })}
          />
          <div style={{ height: panelHeight, flex: 'none', minHeight: 0 }}>
            <DeveloperPanel />
          </div>
        </>
      ) : null}

      <StatusBar
        onOpenShortcuts={() => setDialog('shortcuts')}
        onOpenProjects={() => setDialog('projects')}
      />

      <Suspense fallback={null}>
        {dialog === 'new-project' ? (
          <NewProjectDialog open onClose={closeDialog} />
        ) : null}
        {dialog === 'projects' ? (
          <ProjectsDialog
            open
            onClose={closeDialog}
            onNewProject={() => setDialog('new-project')}
          />
        ) : null}
        {dialog === 'assets' ? <AssetsDialog open onClose={closeDialog} /> : null}
        {dialog === 'settings' ? <SettingsDialog open onClose={closeDialog} /> : null}
        {dialog === 'shortcuts' ? <ShortcutsDialog open onClose={closeDialog} /> : null}
        {dialog === 'import' ? <ImportDialog open onClose={closeDialog} /> : null}
        {dialog === 'search' ? <GlobalSearchDialog open onClose={closeDialog} /> : null}
        {paletteOpen ? (
          <CommandPalette
            open
            commands={paletteCommands}
            onClose={() => setPaletteOpen(false)}
          />
        ) : null}
        {quickOpen ? (
          <QuickOpenDialog
            open
            files={orderedFiles}
            onSelect={(fileId) => {
              const ws = useWorkspaceStore.getState();
              ws.selectFile(fileId);
              update({ activeFile: fileId });
            }}
            onClose={() => setQuickOpen(false)}
          />
        ) : null}
      </Suspense>

      <Dialog
        open={dialog === 'reset'}
        title="Reset current project?"
        description="This replaces all files and assets in the current project with the starter template (index.html, style.css, script.js)."
        onClose={closeDialog}
        footer={
          <>
            <button type="button" className="ui-button ui-button--bordered" onClick={closeDialog}>
              Cancel
            </button>
            <button
              type="button"
              className="ui-button ui-button--danger"
              disabled={resetting}
              onClick={() => void confirmReset()}
            >
              {resetting ? 'Resetting…' : 'Reset project'}
            </button>
          </>
        }
      >
        <div className="dialog-note">
          Export a ZIP first if you want to keep the current project. Reset cannot be undone.
        </div>
      </Dialog>

      <Toasts />
    </div>
  );
}
