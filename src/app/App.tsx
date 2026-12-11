import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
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
import { useRuntimeStore } from '@/stores/runtime-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { notify } from '@/stores/notification-store';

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

  const runPreview = useCallback(() => {
    requestRestart();
  }, [requestRestart]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();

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

      <div className="workspace">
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
      </div>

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
