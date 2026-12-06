import { useCallback, useEffect, useState } from 'react';
import { SplitHandle } from '@/components/SplitHandle';
import { StatusBar } from '@/components/StatusBar';
import { Toasts } from '@/components/Toasts';
import { Topbar } from '@/components/Topbar';
import { Dialog } from '@/components/Dialog';
import { ImportDialog } from '@/features/archive/ImportDialog';
import { AssetsDialog } from '@/features/assets/AssetsDialog';
import { EditorPane } from '@/features/editor/EditorPane';
import { DeveloperPanel } from '@/features/panel/DeveloperPanel';
import { PreviewPanel } from '@/features/preview/PreviewPanel';
import { NewProjectDialog } from '@/features/projects/NewProjectDialog';
import { ProjectsDialog } from '@/features/projects/ProjectsDialog';
import { SettingsDialog } from '@/features/settings/SettingsDialog';
import { ShortcutsDialog } from '@/features/settings/ShortcutsDialog';
import { useAutosave } from '@/hooks/useAutosave';
import { useTheme } from '@/hooks/useTheme';
import { useRuntimeStore } from '@/stores/runtime-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { notify } from '@/stores/notification-store';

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

      <NewProjectDialog open={dialog === 'new-project'} onClose={closeDialog} />
      <ProjectsDialog
        open={dialog === 'projects'}
        onClose={closeDialog}
        onNewProject={() => setDialog('new-project')}
      />
      <AssetsDialog open={dialog === 'assets'} onClose={closeDialog} />
      <SettingsDialog open={dialog === 'settings'} onClose={closeDialog} />
      <ShortcutsDialog open={dialog === 'shortcuts'} onClose={closeDialog} />
      <ImportDialog open={dialog === 'import'} onClose={closeDialog} />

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
