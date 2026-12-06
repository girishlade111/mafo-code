import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpFromLine,
  Copy,
  FolderOpen,
  HardDrive,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Dialog } from '@/components/Dialog';
import { exportProjectZip } from '@/services/archive/zip-export';
import { listProjectAssetMetas } from '@/services/storage/asset-repository';
import {
  formatByteSize,
  getBrowserStorageEstimate,
  requestPersistentStorage,
} from '@/services/storage/storage-stats';
import { loadWorkspace } from '@/services/storage/workspace-repository';
import { notify } from '@/stores/notification-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import type { ProjectRecord, StorageEstimateInfo } from '@/types';

type SortField = 'lastOpened' | 'name' | 'size';

interface ProjectsDialogProps {
  open: boolean;
  onClose: () => void;
  onNewProject: () => void;
}

export function ProjectsDialog({ open, onClose, onNewProject }: ProjectsDialogProps) {
  return open ? <ProjectsSession onClose={onClose} onNewProject={onNewProject} /> : null;
}

function formatDate(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function ProjectsSession({
  onClose,
  onNewProject,
}: Omit<ProjectsDialogProps, 'open'>) {
  const activeProject = useWorkspaceStore((state) => state.activeProject);
  const projects = useWorkspaceStore((state) => state.projects);
  const refreshProjects = useWorkspaceStore((state) => state.refreshProjects);
  const openProject = useWorkspaceStore((state) => state.openProject);
  const renameProject = useWorkspaceStore((state) => state.renameProject);
  const duplicateProject = useWorkspaceStore((state) => state.duplicateProject);
  const deleteProject = useWorkspaceStore((state) => state.deleteProject);
  const deleteAllProjects = useWorkspaceStore((state) => state.deleteAllProjects);

  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('lastOpened');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [estimate, setEstimate] = useState<StorageEstimateInfo | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; value: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectRecord | null>(null);
  const [confirmDeleteSelected, setConfirmDeleteSelected] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStorageInfo = useCallback(async () => {
    const info = await getBrowserStorageEstimate();
    setEstimate(info);
  }, []);

  useEffect(() => {
    void refreshProjects();
    void loadStorageInfo();
  }, [refreshProjects, loadStorageInfo]);

  const totalProjectBytes = useMemo(
    () => projects.reduce((sum, item) => sum + (item.estimatedByteSize || 0), 0),
    [projects],
  );

  const visibleProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? projects.filter((p) => p.name.toLowerCase().includes(q))
      : [...projects];
    filtered.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'size') return b.estimatedByteSize - a.estimatedByteSize;
      return b.lastOpenedAt - a.lastOpenedAt;
    });
    return filtered;
  }, [projects, query, sortBy]);

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleOpen = async (project: ProjectRecord) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await openProject(project.id);
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? 'Could not open the selected project.');
      return;
    }
    notify('success', `Opened project "${project.name}".`);
    onClose();
  };

  const handleRenameSubmit = async () => {
    if (!renaming || busy) return;
    const trimmed = renaming.value.trim();
    if (!trimmed) {
      setError('Project name cannot be empty.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await renameProject(renaming.id, trimmed);
      setRenaming(null);
      notify('success', `Renamed project to "${trimmed}".`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Rename failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicate = async (project: ProjectRecord) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const copy = await duplicateProject(project.id, `${project.name} Copy`);
      if (copy) {
        notify('success', `Duplicated project as "${copy.name}".`);
        await loadStorageInfo();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not duplicate project.');
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async (project: ProjectRecord) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const state = useWorkspaceStore.getState();
      if (state.activeProject?.id === project.id) {
        const filename = await exportProjectZip(
          state.workspace,
          Object.values(state.assets),
          project.name,
        );
        notify('success', `Exported ${filename}.`);
      } else {
        const wsResult = await loadWorkspace(project.id);
        if (wsResult.status !== 'found') {
          throw new Error('Project workspace could not be loaded.');
        }
        const assets = await listProjectAssetMetas(project.id);
        const filename = await exportProjectZip(wsResult.workspace, assets, project.name);
        notify('success', `Exported ${filename}.`);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'ZIP export failed.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDeleteOne = async () => {
    if (!deleteTarget || busy) return;
    setBusy(true);
    setError(null);
    try {
      const targetName = deleteTarget.name;
      await deleteProject(deleteTarget.id);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      setDeleteTarget(null);
      await loadStorageInfo();
      notify('success', `Deleted project "${targetName}".`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Project deletion failed.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDeleteBatch = async () => {
    if (selectedIds.size === 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const ids = [...selectedIds];
      for (const id of ids) {
        await deleteProject(id);
      }
      setSelectedIds(new Set());
      setConfirmDeleteSelected(false);
      await loadStorageInfo();
      notify('success', `Deleted ${ids.length} project${ids.length === 1 ? '' : 's'}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Batch deletion failed.');
    } finally {
      setBusy(false);
    }
  };

  const confirmClearAll = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteAllProjects();
      setSelectedIds(new Set());
      setConfirmDeleteAll(false);
      await loadStorageInfo();
      notify('success', 'Deleted all saved Code Compiler projects.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete projects.');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestPersistence = async () => {
    const granted = await requestPersistentStorage();
    await loadStorageInfo();
    if (granted === true) {
      notify('success', 'Browser persistent storage permission granted.');
    } else if (granted === false) {
      notify('info', 'Browser kept storage as best-effort (not persistent).');
    } else {
      notify('warning', 'Persistent storage API is not supported in this browser.');
    }
  };

  const usagePercent =
    estimate?.supported && estimate.usage !== null && estimate.quota && estimate.quota > 0
      ? Math.min(100, Math.round((estimate.usage / estimate.quota) * 1000) / 10)
      : null;

  return (
    <Dialog
      open
      title="Manage projects"
      description="Manage locally saved projects and browser storage."
      wide
      onClose={() => !busy && onClose()}
      footer={
        <>
          <button
            type="button"
            className="ui-button ui-button--bordered"
            disabled={busy || projects.length === 0}
            onClick={() => {
              setConfirmDeleteAll(true);
              setConfirmDeleteSelected(false);
              setDeleteTarget(null);
            }}
          >
            <Trash2 size={13} strokeWidth={1.8} aria-hidden="true" />
            Delete all
          </button>
          <span className="preview-toolbar__spacer" />
          <button
            type="button"
            className="ui-button ui-button--bordered"
            disabled={busy}
            onClick={() => {
              onClose();
              onNewProject();
            }}
          >
            <Plus size={13} strokeWidth={1.8} aria-hidden="true" />
            New project
          </button>
          <button
            type="button"
            className="ui-button ui-button--primary"
            disabled={busy}
            onClick={onClose}
          >
            Done
          </button>
        </>
      }
    >
      <div className="storage-summary" role="region" aria-label="Storage summary">
        <div className="storage-summary__row">
          <span className="storage-summary__label">
            <HardDrive size={13} strokeWidth={1.8} aria-hidden="true" />
            Saved projects ({projects.length})
          </span>
          <span className="storage-summary__value">
            {formatByteSize(totalProjectBytes)} project data
          </span>
        </div>
        <div className="storage-summary__row">
          <span className="storage-summary__hint">
            Browser origin storage (includes all site data for this origin):
          </span>
          <span className="storage-summary__value">
            {estimate === null
              ? 'Checking…'
              : estimate.supported && estimate.usage !== null && estimate.quota !== null
                ? `${formatByteSize(estimate.usage)} / ${formatByteSize(estimate.quota)}${
                    usagePercent !== null ? ` (${usagePercent}%)` : ''
                  }`
                : 'Estimate unavailable in this browser'}
          </span>
        </div>
        {estimate?.supported ? (
          <div className="storage-summary__row">
            <span className="storage-summary__hint">
              Persistence:{' '}
              {estimate.persisted === true
                ? 'Granted (best-effort retention)'
                : estimate.persisted === false
                  ? 'Best-effort (may clear under disk pressure)'
                  : 'Unknown'}
            </span>
            {estimate.persisted === false &&
            typeof navigator !== 'undefined' &&
            typeof navigator.storage?.persist === 'function' ? (
              <button
                type="button"
                className="ui-button ui-button--bordered ui-button--small"
                onClick={() => void handleRequestPersistence()}
              >
                Request persistent storage
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="dialog-note dialog-note--error" role="alert" style={{ marginTop: 10 }}>
          {error}
        </div>
      ) : null}

      {deleteTarget ? (
        <div className="dialog-note dialog-note--error" role="alertdialog" style={{ marginTop: 10 }}>
          <div>
            Delete <strong>{deleteTarget.name}</strong> ({formatByteSize(deleteTarget.estimatedByteSize)})?
            This removes its workspace, files, and stored assets permanently.
          </div>
          <div className="import-replace-actions" style={{ marginTop: 8 }}>
            <button
              type="button"
              className="ui-button ui-button--bordered ui-button--small"
              disabled={busy}
              onClick={() => void handleExport(deleteTarget)}
            >
              Export ZIP backup
            </button>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="ui-button ui-button--bordered ui-button--small"
                disabled={busy}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="ui-button ui-button--danger ui-button--bordered ui-button--small"
                disabled={busy}
                onClick={() => void confirmDeleteOne()}
              >
                {busy ? 'Deleting…' : 'Confirm delete'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {confirmDeleteSelected ? (
        <div className="dialog-note dialog-note--error" role="alertdialog" style={{ marginTop: 10 }}>
          <div>
            Delete {selectedIds.size} selected project{selectedIds.size === 1 ? '' : 's'} and all
            associated assets permanently?
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8, justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="ui-button ui-button--bordered ui-button--small"
              disabled={busy}
              onClick={() => setConfirmDeleteSelected(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="ui-button ui-button--danger ui-button--bordered ui-button--small"
              disabled={busy}
              onClick={() => void confirmDeleteBatch()}
            >
              {busy ? 'Deleting…' : 'Delete selected'}
            </button>
          </div>
        </div>
      ) : null}

      {confirmDeleteAll ? (
        <div className="dialog-note dialog-note--error" role="alertdialog" style={{ marginTop: 10 }}>
          <div>
            Delete all {projects.length} saved Code Compiler projects and stored assets? Your UI
            theme and editor preferences are preserved.
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8, justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="ui-button ui-button--bordered ui-button--small"
              disabled={busy}
              onClick={() => setConfirmDeleteAll(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="ui-button ui-button--danger ui-button--bordered ui-button--small"
              disabled={busy}
              onClick={() => void confirmClearAll()}
            >
              {busy ? 'Deleting…' : 'Confirm delete all'}
            </button>
          </div>
        </div>
      ) : null}

      <div className="projects-toolbar">
        <input
          type="search"
          className="ui-input"
          aria-label="Search projects"
          placeholder="Search projects..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="projects-sort" role="group" aria-label="Sort projects">
          {(
            [
              ['lastOpened', 'Recent'],
              ['name', 'Name'],
              ['size', 'Size'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`filter-chip${sortBy === key ? ' is-active' : ''}`}
              aria-pressed={sortBy === key}
              onClick={() => setSortBy(key)}
            >
              {label}
            </button>
          ))}
        </div>
        {selectedIds.size > 0 ? (
          <button
            type="button"
            className="ui-button ui-button--danger ui-button--bordered ui-button--small"
            disabled={busy}
            onClick={() => setConfirmDeleteSelected(true)}
          >
            Delete selected ({selectedIds.size})
          </button>
        ) : null}
      </div>

      {visibleProjects.length === 0 ? (
        <div className="panel-empty" style={{ padding: 28 }}>
          <span className="panel-empty__title">
            {projects.length === 0 ? 'No saved projects' : 'No matching projects'}
          </span>
          <span>
            {projects.length === 0
              ? 'Create a new project or import one to get started.'
              : 'Try a different search term.'}
          </span>
        </div>
      ) : (
        <ul className="projects-list">
          {visibleProjects.map((project) => {
            const isActive = activeProject?.id === project.id;
            const isRenaming = renaming?.id === project.id;
            return (
              <li key={project.id} className={`project-row${isActive ? ' is-active' : ''}`}>
                <input
                  type="checkbox"
                  aria-label={`Select ${project.name}`}
                  checked={selectedIds.has(project.id)}
                  disabled={busy}
                  onChange={() => toggleSelected(project.id)}
                />
                <div className="project-row__main">
                  {isRenaming ? (
                    <div className="project-row__rename">
                      <input
                        className="ui-input"
                        aria-label="New project name"
                        value={renaming.value}
                        autoFocus
                        onChange={(event) =>
                          setRenaming({ id: project.id, value: event.target.value })
                        }
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            void handleRenameSubmit();
                          } else if (event.key === 'Escape') {
                            setRenaming(null);
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="ui-button ui-button--bordered ui-button--small"
                        onClick={() => void handleRenameSubmit()}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="ui-button ui-button--small"
                        onClick={() => setRenaming(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="project-row__title-line">
                      <span className="project-row__name">{project.name}</span>
                      {isActive ? <span className="project-row__badge">Active</span> : null}
                    </div>
                  )}
                  <div className="project-row__meta">
                    {project.fileCount} file{project.fileCount === 1 ? '' : 's'}
                    {project.assetCount > 0
                      ? ` · ${project.assetCount} asset${project.assetCount === 1 ? '' : 's'}`
                      : ''}
                    {' · '}
                    {formatByteSize(project.estimatedByteSize)}
                    {' · '}
                    {formatDate(project.lastOpenedAt || project.updatedAt)}
                  </div>
                </div>
                <div className="project-row__actions">
                  {!isActive ? (
                    <button
                      type="button"
                      className="ui-button ui-button--bordered ui-button--small"
                      disabled={busy}
                      onClick={() => void handleOpen(project)}
                      aria-label={`Open ${project.name}`}
                    >
                      <FolderOpen size={12} strokeWidth={1.8} aria-hidden="true" />
                      Open
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="ui-button ui-button--icon ui-button--small"
                    disabled={busy}
                    aria-label={`Rename ${project.name}`}
                    data-tooltip="Rename"
                    onClick={() => setRenaming({ id: project.id, value: project.name })}
                  >
                    <Pencil size={12} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    className="ui-button ui-button--icon ui-button--small"
                    disabled={busy}
                    aria-label={`Duplicate ${project.name}`}
                    data-tooltip="Duplicate"
                    onClick={() => void handleDuplicate(project)}
                  >
                    <Copy size={12} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    className="ui-button ui-button--icon ui-button--small"
                    disabled={busy}
                    aria-label={`Export ${project.name} as ZIP`}
                    data-tooltip="Export ZIP"
                    onClick={() => void handleExport(project)}
                  >
                    <ArrowUpFromLine size={12} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    className="ui-button ui-button--icon ui-button--small ui-button--danger"
                    disabled={busy}
                    aria-label={`Delete ${project.name}`}
                    data-tooltip="Delete"
                    onClick={() => {
                      setDeleteTarget(project);
                      setConfirmDeleteSelected(false);
                      setConfirmDeleteAll(false);
                    }}
                  >
                    <Trash2 size={12} strokeWidth={1.8} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
