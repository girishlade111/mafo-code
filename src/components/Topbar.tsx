import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  ChevronDown,
  Clock,
  Code2,
  FolderKanban,
  FolderOpen,
  FolderPlus,
  Image,
  Keyboard,
  Moon,
  PanelBottom,
  PanelRight,
  RotateCcw,
  Save,
  Settings,
  Sun,
} from 'lucide-react';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { useRuntimeStore } from '@/stores/runtime-store';
import { notify } from '@/stores/notification-store';
import { exportProjectZip } from '@/services/archive/zip-export';
import { exportStandaloneHtml } from '@/services/archive/html-export';
import { formatByteSize } from '@/services/storage/storage-stats';

interface TopbarProps {
  onNewProject: () => void;
  onOpenProjects: () => void;
  onOpenAssets: () => void;
  onOpenSettings: () => void;
  onOpenShortcuts: () => void;
  onOpenImport: () => void;
  onRequestReset: () => void;
}

function formatShortDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export function Topbar({
  onNewProject,
  onOpenProjects,
  onOpenAssets,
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
  const assets = useWorkspaceStore((state) => state.assets);
  const activeProject = useWorkspaceStore((state) => state.activeProject);
  const projects = useWorkspaceStore((state) => state.projects);
  const openProject = useWorkspaceStore((state) => state.openProject);
  const requestRestart = useRuntimeStore((state) => state.requestRestart);

  const [menuOpen, setMenuOpen] = useState(false);
  const [recentOpen, setRecentOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const projectButton = useRef<HTMLButtonElement>(null);

  const fileCount = workspace.fileOrder.length;
  const assetCount = Object.keys(assets).length;
  const entryFile = workspace.entryFileId ? workspace.files[workspace.entryFileId] : null;
  const workspaceSummary = !activeProject
    ? 'No active project'
    : fileCount === 0 && assetCount === 0
      ? `${activeProject.name} · Empty`
      : [
          activeProject.name,
          `${fileCount} file${fileCount === 1 ? '' : 's'}`,
          assetCount > 0 ? `${assetCount} asset${assetCount === 1 ? '' : 's'}` : null,
          entryFile ? entryFile.path : null,
        ]
          .filter(Boolean)
          .join(' · ');

  const recentProjects = projects.slice(0, 6);

  useEffect(() => {
    if (!menuOpen) {
      setRecentOpen(false);
      return undefined;
    }
    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const items = () =>
      Array.from(
        menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [],
      );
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
    notify(
      ok ? 'success' : 'warning',
      ok ? 'Project saved locally.' : 'Could not save the project.',
    );
  };

  const exportZip = async () => {
    if (exporting) return;
    const state = useWorkspaceStore.getState();
    const assetList = Object.values(state.assets);
    if (state.workspace.fileOrder.length === 0 && assetList.length === 0) {
      notify('warning', 'There are no files or assets in the project to export.');
      return;
    }
    setExporting(true);
    setMenuOpen(false);
    projectButton.current?.focus();
    try {
      const filename = await exportProjectZip(
        state.workspace,
        assetList,
        state.activeProject?.name,
      );
      notify('success', `Download started: ${filename}.`);
    } catch {
      notify('error', 'The ZIP export failed. Try again.');
    } finally {
      setExporting(false);
    }
  };

  const exportHtml = async () => {
    if (exporting) return;
    const state = useWorkspaceStore.getState();
    setExporting(true);
    setMenuOpen(false);
    projectButton.current?.focus();
    try {
      const { filename, missing } = await exportStandaloneHtml(
        state.workspace,
        state.assets,
        state.activeProject?.name,
      );
      notify(
        missing.length > 0 ? 'warning' : 'success',
        missing.length > 0
          ? `Download started: ${filename}. ${missing.length} asset${missing.length === 1 ? '' : 's'} could not be inlined.`
          : `Download started: ${filename}.`,
      );
    } catch {
      notify('error', 'The single-file HTML export failed. Try again.');
    } finally {
      setExporting(false);
    }
  };

  const handleOpenRecent = async (projectId: string, projectName: string) => {
    setMenuOpen(false);
    const result = await openProject(projectId);
    if (!result.ok) {
      notify('error', result.error ?? `Could not open ${projectName}.`);
      return;
    }
    notify('success', `Opened "${projectName}".`);
  };

  return (
    <header className="topbar">
      <div className="topbar__brand">
        <span className="topbar__mark" aria-hidden="true">
          <Code2 size={12} strokeWidth={1.9} />
        </span>
        <span className="topbar__name">Mafó Code</span>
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
          aria-label="Save project"
          data-tooltip="Save (Ctrl+S)"
          disabled={!activeProject}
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
            <div className="menu menu--wide" role="menu" aria-label="Project actions">
              <button
                type="button"
                role="menuitem"
                className="menu__item"
                onClick={() => {
                  setMenuOpen(false);
                  projectButton.current?.focus();
                  onNewProject();
                }}
              >
                <FolderPlus size={13} strokeWidth={1.8} />
                New project…
              </button>
              <button
                type="button"
                role="menuitem"
                className="menu__item"
                onClick={() => {
                  setMenuOpen(false);
                  projectButton.current?.focus();
                  onOpenProjects();
                }}
              >
                <FolderOpen size={13} strokeWidth={1.8} />
                Open project…
              </button>
              <button
                type="button"
                role="menuitem"
                className="menu__item"
                aria-expanded={recentOpen}
                onClick={() => setRecentOpen((v) => !v)}
              >
                <Clock size={13} strokeWidth={1.8} />
                <span style={{ flex: 1 }}>Recent projects</span>
                <ChevronDown size={11} strokeWidth={1.8} />
              </button>
              {recentOpen ? (
                <div className="menu__recent" role="group" aria-label="Recent projects">
                  {recentProjects.length === 0 ? (
                    <div className="menu__sublabel">No saved projects</div>
                  ) : (
                    recentProjects.map((project) => (
                      <button
                        key={project.id}
                        type="button"
                        role="menuitem"
                        className="menu__item menu__item--indent"
                        onClick={() => void handleOpenRecent(project.id, project.name)}
                      >
                        <span className="editor-file-menu__path">{project.name}</span>
                        <span className="menu__submeta">
                          {project.fileCount}f · {formatByteSize(project.estimatedByteSize)} ·{' '}
                          {formatShortDate(project.lastOpenedAt || project.updatedAt)}
                        </span>
                        {activeProject?.id === project.id ? <Check size={11} /> : null}
                      </button>
                    ))
                  )}
                </div>
              ) : null}
              <button
                type="button"
                role="menuitem"
                className="menu__item"
                onClick={() => {
                  setMenuOpen(false);
                  projectButton.current?.focus();
                  onOpenProjects();
                }}
              >
                <FolderKanban size={13} strokeWidth={1.8} />
                Manage projects &amp; storage…
              </button>

              <div className="menu__separator" role="separator" />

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
                disabled={exporting || (fileCount === 0 && assetCount === 0)}
                onClick={() => void exportZip()}
              >
                <ArrowUpFromLine size={13} strokeWidth={1.8} />
                Export ZIP
              </button>
              <button
                type="button"
                role="menuitem"
                className="menu__item"
                disabled={exporting || fileCount === 0}
                onClick={() => void exportHtml()}
              >
                <ArrowUpFromLine size={13} strokeWidth={1.8} />
                Export single HTML
              </button>
              <button
                type="button"
                role="menuitem"
                className="menu__item"
                disabled={!activeProject}
                onClick={() => {
                  setMenuOpen(false);
                  projectButton.current?.focus();
                  onOpenAssets();
                }}
              >
                <Image size={13} strokeWidth={1.8} />
                Project assets…
              </button>

              <div className="menu__separator" role="separator" />

              <button
                type="button"
                role="menuitem"
                className="menu__item"
                disabled={!activeProject}
                onClick={() => {
                  setMenuOpen(false);
                  void save();
                }}
              >
                <Check size={13} strokeWidth={1.8} />
                Save project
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
                disabled={!activeProject}
                onClick={() => {
                  setMenuOpen(false);
                  onRequestReset();
                }}
              >
                <RotateCcw size={13} strokeWidth={1.8} />
                Reset current project
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
