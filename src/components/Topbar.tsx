import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Code2,
  ArrowUpFromLine,
  Keyboard,
  Moon,
  PanelBottom,
  PanelRight,
  RotateCcw,
  Save,
  Settings,
  Sun,
  ArrowDownToLine,
} from 'lucide-react';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { useRuntimeStore } from '@/stores/runtime-store';
import { notify } from '@/stores/notification-store';
import { exportProjectZip } from '@/services/archive/zip-export';

interface TopbarProps {
  onOpenSettings: () => void;
  onOpenShortcuts: () => void;
  onOpenImport: () => void;
  onRequestReset: () => void;
}

export function Topbar({
  onOpenSettings,
  onOpenShortcuts,
  onOpenImport,
  onRequestReset,
}: TopbarProps) {
  const theme = useSettingsStore((state) => state.theme);
  const panelOpen = useSettingsStore((state) => state.panelOpen);
  const previewOpen = useSettingsStore((state) => state.previewOpen);
  const previewLabel = previewOpen ? 'Hide Live Preview' : 'Show Live Preview';
  const panelLabel = panelOpen ? 'Hide Developer Panel' : 'Show Developer Panel';
  const mobileView = useSettingsStore((state) => state.mobileView);
  const update = useSettingsStore((state) => state.update);
  const saveNow = useWorkspaceStore((state) => state.saveNow);
  const workspace = useWorkspaceStore((state) => state.workspace);
  const requestRestart = useRuntimeStore((state) => state.requestRestart);

  const [menuOpen, setMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const projectButton = useRef<HTMLButtonElement>(null);

  const fileCount = workspace.fileOrder.length;
  const entryFile = workspace.entryFileId ? workspace.files[workspace.entryFileId] : null;
  const workspaceSummary =
    fileCount === 0
      ? 'Empty workspace'
      : entryFile
        ? `${fileCount} file${fileCount === 1 ? '' : 's'} · ${entryFile.path}`
        : `${fileCount} file${fileCount === 1 ? '' : 's'}`;

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const items = () =>
      Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? []);
    items()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
        projectButton.current?.focus();
        return;
      }
      if (
        !menuRef.current?.contains(document.activeElement) ||
        !['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)
      ) {
        return;
      }
      const options = items();
      if (!options.length) return;
      event.preventDefault();
      const index = options.indexOf(document.activeElement as HTMLButtonElement);
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? options.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
      options[next]?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const save = async () => {
    const ok = await saveNow({ explicit: true });
    notify(ok ? 'success' : 'warning', ok ? 'Workspace saved locally.' : 'Could not save the workspace.');
  };

  const exportZip = async () => {
    if (exporting) return;
    const current = useWorkspaceStore.getState().workspace;
    if (current.fileOrder.length === 0) {
      notify('warning', 'There are no files in the workspace to export.');
      return;
    }
    setExporting(true);
    setMenuOpen(false);
    projectButton.current?.focus();
    try {
      const filename = await exportProjectZip(current);
      notify('success', `Download started: ${filename}.`);
    } catch {
      notify('error', 'The ZIP export failed. Try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <header className="topbar">
      <div className="topbar__brand">
        <span className="topbar__mark" aria-hidden="true">
          <Code2 size={12} strokeWidth={1.9} />
        </span>
        <span className="topbar__name">Code Compiler</span>
        <span className="topbar__label" style={{ color: 'var(--text-muted)', fontSize: 10 }}>
          {workspaceSummary}
        </span>
      </div>

      <div className="topbar__actions">
        <div className="mobile-switch" role="tablist" aria-label="Mobile workspace view">
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === 'editor'}
            className="mobile-switch__button"
            onClick={() => update({ mobileView: 'editor' })}
          >
            Editor
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === 'preview'}
            className="mobile-switch__button"
            onClick={() => update({ previewOpen: true, mobileView: 'preview' })}
          >
            Preview
          </button>
        </div>

        <button
          type="button"
          className="ui-button ui-button--small"
          onClick={requestRestart}
          data-tooltip="Reload the preview"
        >
          <RotateCcw size={13} strokeWidth={1.8} />
          <span className="topbar__nameshort">Run</span>
        </button>

        <button
          type="button"
          className="ui-button ui-button--icon ui-button--desktop"
          aria-label="Save workspace"
          data-tooltip="Save (Ctrl+S)"
          onClick={() => void save()}
        >
          <Save size={14} strokeWidth={1.8} />
        </button>

        <button
          type="button"
          className={`ui-button ui-button--icon${panelOpen ? ' is-active' : ''}`}
          aria-label={panelLabel}
          aria-pressed={panelOpen}
          data-tooltip={panelLabel}
          onClick={() => update({ panelOpen: !panelOpen })}
        >
          <PanelBottom size={14} strokeWidth={1.8} />
        </button>

        <button
          type="button"
          className={`ui-button ui-button--icon${previewOpen ? ' is-active' : ''}`}
          aria-label={previewLabel}
          aria-pressed={previewOpen}
          data-tooltip={previewLabel}
          onClick={() =>
            update({ previewOpen: !previewOpen, mobileView: previewOpen ? 'editor' : 'preview' })
          }
        >
          <PanelRight size={14} strokeWidth={1.8} />
        </button>

        <button
          type="button"
          className="ui-button ui-button--icon"
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          data-tooltip={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          onClick={() => update({ theme: theme === 'dark' ? 'light' : 'dark' })}
        >
          {theme === 'dark' ? (
            <Sun size={14} strokeWidth={1.8} />
          ) : (
            <Moon size={14} strokeWidth={1.8} />
          )}
        </button>

        <button
          type="button"
          className="ui-button ui-button--icon"
          aria-label="Open settings"
          data-tooltip="Settings (Ctrl+,)"
          onClick={onOpenSettings}
        >
          <Settings size={14} strokeWidth={1.8} />
        </button>

        <span className="topbar__divider" aria-hidden="true" />

        <div className="menu-anchor" ref={menuRef}>
          <button
            type="button"
            className="ui-button ui-button--small"
            ref={projectButton}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' && !menuOpen) {
                event.preventDefault();
                setMenuOpen(true);
              }
            }}
            onClick={() => setMenuOpen((value) => !value)}
          >
            Project
            <ChevronDown size={12} strokeWidth={1.8} />
          </button>
          {menuOpen ? (
            <div className="menu" role="menu" aria-label="Project actions">
              <button
                type="button"
                role="menuitem"
                className="menu__item"
                onClick={() => {
                  setMenuOpen(false);
                  projectButton.current?.focus();
                  onOpenImport();
                }}
              >
                <ArrowDownToLine size={13} strokeWidth={1.8} />
                Import project…
              </button>
              <button
                type="button"
                role="menuitem"
                className="menu__item"
                disabled={exporting || fileCount === 0}
                onClick={() => void exportZip()}
              >
                <ArrowUpFromLine size={13} strokeWidth={1.8} />
                Export ZIP
              </button>
              <div className="menu__separator" role="separator" />
              <button
                type="button"
                role="menuitem"
                className="menu__item"
                onClick={() => {
                  setMenuOpen(false);
                  void save();
                }}
              >
                <Check size={13} strokeWidth={1.8} />
                Save workspace
              </button>
              <button
                type="button"
                role="menuitem"
                className="menu__item"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenShortcuts();
                }}
              >
                <Keyboard size={13} strokeWidth={1.8} />
                Keyboard shortcuts
              </button>
              <div className="menu__separator" role="separator" />
              <button
                type="button"
                role="menuitem"
                className="menu__item"
                onClick={() => {
                  setMenuOpen(false);
                  onRequestReset();
                }}
              >
                <RotateCcw size={13} strokeWidth={1.8} />
                Reset workspace
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
