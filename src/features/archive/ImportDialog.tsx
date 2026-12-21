import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Braces,
  FileCode2,
  FileJson,
  FileText,
  Film,
  Hash,
  Image,
  Music,
  Shapes,
  Type,
  X,
} from 'lucide-react';
import type {
  AssetCategory,
  ImportConflict,
  ImportMode,
  ImportResult,
  ProjectLanguage,
} from '@/types';
import { ASSET_CATEGORY_LABEL, LANGUAGE_LABEL } from '@/services/project/project-types';
import { parseSourceFiles, ZipImportError } from '@/services/archive/source-import';
import { parseProjectZip } from '@/services/archive/zip-import';
import { exportProjectZip } from '@/services/archive/zip-export';
import { getBrowserStorageEstimate, formatByteSize } from '@/services/storage/storage-stats';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { notify } from '@/stores/notification-store';
import { Dialog } from '@/components/Dialog';
import { FilePicker, type ImportMode as PickerMode } from './FilePicker';

const PICKER_MODES = [
  ['files', 'Files'],
  ['folder', 'Folder'],
  ['zip', 'ZIP archive'],
] as const;

const LANGUAGE_ICONS: Record<ProjectLanguage, typeof FileCode2> = {
  html: FileCode2,
  css: Hash,
  javascript: Braces,
  jsx: Braces,
  typescript: Braces,
  tsx: Braces,
  json: FileJson,
  markdown: FileText,
};

const ASSET_ICONS: Record<AssetCategory, typeof Image> = {
  image: Image,
  svg: Shapes,
  font: Type,
  video: Film,
  audio: Music,
};

function sizeOf(content: string, size?: number): number {
  return size ?? new TextEncoder().encode(content).length;
}

interface ImportDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ImportDialog({ open, onClose }: ImportDialogProps) {
  return open ? <ImportSession onClose={onClose} /> : null;
}

function ImportSession({ onClose }: Pick<ImportDialogProps, 'onClose'>) {
  const workspace = useWorkspaceStore((state) => state.workspace);
  const assets = useWorkspaceStore((state) => state.assets);
  const activeProject = useWorkspaceStore((state) => state.activeProject);

  const [pickerMode, setPickerMode] = useState<PickerMode>('files');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<ImportMode>('merge');
  const [projectName, setProjectName] = useState('Imported Project');
  const [conflict, setConflict] = useState<ImportConflict>('skip');
  const [conflictDecisions, setConflictDecisions] = useState<Record<string, ImportConflict>>({});
  const [replaceConfirmed, setReplaceConfirmed] = useState(false);
  const [entryPath, setEntryPath] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const committing = useRef(false);

  useEffect(() => () => request.current?.abort(), []);

  const reset = () => {
    request.current?.abort();
    setResult(null);
    setSelectedPaths(new Set());
    setConflictDecisions({});
    setReplaceConfirmed(false);
    setEntryPath(null);
    setError(null);
    setStorageWarning(null);
    setBusy(false);
  };

  const select = async (files: File[], nextMode: PickerMode) => {
    reset();
    setPickerMode(nextMode);
    setMode(nextMode === 'folder' || nextMode === 'zip' ? 'new-project' : 'merge');
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    try {
      const first = files[0];
      if (!first) return;
      const parsed =
        nextMode === 'zip'
          ? await parseProjectZip(first, controller.signal)
          : await parseSourceFiles(files, nextMode === 'folder', controller.signal);
      if (controller.signal.aborted) return;
      const allPaths = [
        ...parsed.files.map((item) => item.path),
        ...parsed.assets.map((item) => item.path),
      ];
      setResult(parsed);
      setSelectedPaths(new Set(allPaths));
      setEntryPath(parsed.suggestedEntry);
      setProjectName(parsed.proposedProjectName);

      const est = await getBrowserStorageEstimate();
      if (est.supported && est.usage !== null && est.quota !== null) {
        const importBytes =
          parsed.files.reduce((s, f) => s + sizeOf(f.content, f.size), 0) +
          parsed.assets.reduce((s, a) => s + a.byteSize, 0);
        if (est.usage + importBytes > est.quota * 0.95) {
          setStorageWarning(
            `Browser origin storage is nearly full (${formatByteSize(est.usage)} of ${formatByteSize(est.quota)}). Importing ${formatByteSize(importBytes)} may exceed available quota.`,
          );
        }
      }
    } catch (caught) {
      if (!controller.signal.aborted) {
        setError(caught instanceof ZipImportError ? caught.message : 'Could not read the selection.');
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };

  const remove = (path: string) => {
    if (!result) return;
    const files = result.files.filter((file) => file.path !== path);
    const nextAssets = result.assets.filter((asset) => asset.path !== path);
    const nextSelected = new Set(selectedPaths);
    nextSelected.delete(path);
    const suggestedEntry = result.suggestedEntry === path ? null : result.suggestedEntry;
    setResult({ ...result, files, assets: nextAssets, suggestedEntry });
    setSelectedPaths(nextSelected);
    if (entryPath === path) setEntryPath(suggestedEntry);
  };

  const togglePath = (path: string) => {
    setSelectedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const close = useCallback(() => {
    if (!committing.current) onClose();
  }, [onClose]);

  const selectedCandidates = useMemo(
    () => (result ? result.files.filter((file) => selectedPaths.has(file.path)) : []),
    [result, selectedPaths],
  );

  const selectedAssets = useMemo(
    () => (result ? result.assets.filter((asset) => selectedPaths.has(asset.path)) : []),
    [result, selectedPaths],
  );

  const totalSelectedCount = selectedCandidates.length + selectedAssets.length;
  const totalAvailableCount = (result?.files.length ?? 0) + (result?.assets.length ?? 0);

  const existingPaths = useMemo(
    () =>
      new Set([
        ...Object.values(workspace.files).map((file) => file.path),
        ...Object.values(assets).map((asset) => asset.path),
      ]),
    [workspace.files, assets],
  );

  const conflicts = useMemo(
    () =>
      mode === 'merge'
        ? [
            ...selectedCandidates.map((f) => f.path),
            ...selectedAssets.map((a) => a.path),
          ].filter((p) => existingPaths.has(p))
        : [],
    [mode, selectedCandidates, selectedAssets, existingPaths],
  );

  const totalEligibleBytes = useMemo(
    () =>
      (result?.files ?? []).reduce((sum, item) => sum + sizeOf(item.content, item.size), 0) +
      (result?.assets ?? []).reduce((sum, item) => sum + item.byteSize, 0),
    [result],
  );

  const hasRenameResolution =
    mode === 'merge' &&
    conflicts.some((path) => (conflictDecisions[path] ?? conflict) === 'rename');

  const htmlFiles = selectedCandidates.filter((file) => file.language === 'html');

  const exportBackup = async () => {
    try {
      const current = useWorkspaceStore.getState();
      const filename = await exportProjectZip(
        current.workspace,
        Object.values(current.assets),
        current.activeProject?.name,
      );
      notify('success', `Backup exported: ${filename}.`);
    } catch {
      notify('error', 'Could not export backup ZIP.');
    }
  };

  const apply = async () => {
    if (totalSelectedCount === 0 || committing.current || busy) return;
    if (mode === 'replace' && !replaceConfirmed) return;
    if (mode === 'new-project' && !projectName.trim()) return;
    committing.current = true;
    setImporting(true);
    try {
      const store = useWorkspaceStore.getState();
      const effectiveMode: ImportMode =
        !store.activeProject && mode === 'merge' ? 'new-project' : mode;
      const counts = await store.applyImport(
        selectedCandidates,
        {
          mode: effectiveMode,
          conflict,
          conflictDecisions,
          entryPath,
          projectName: projectName.trim() || 'Imported Project',
        },
        selectedAssets,
      );
      const ok =
        effectiveMode === 'new-project' ? true : await store.saveNow({ explicit: true });
      if (counts.added + counts.updated === 0) {
        notify('warning', 'Nothing imported. Every item was skipped.');
      } else {
        const parts = [`${counts.added} added`];
        if (counts.updated > 0) parts.push(`${counts.updated} updated`);
        if (counts.renamed > 0) parts.push(`${counts.renamed} renamed`);
        if (counts.skipped > 0) parts.push(`${counts.skipped} skipped`);
        notify(
          ok ? 'success' : 'error',
          ok
            ? effectiveMode === 'new-project'
              ? `Created project "${projectName.trim()}" (${parts.join(', ')}).`
              : `Imported ${parts.join(', ')}.`
            : 'Files imported in memory but could not be saved locally. Export a ZIP to keep them.',
        );
      }
      onClose();
    } finally {
      committing.current = false;
      setImporting(false);
    }
  };

  const canImport =
    totalSelectedCount > 0 &&
    !busy &&
    !importing &&
    (mode !== 'replace' || replaceConfirmed) &&
    (mode !== 'new-project' || projectName.trim().length > 0);

  return (
    <Dialog
      open
      title="Import project"
      description="Import source files, a project folder, or a ZIP archive including local assets."
      wide
      onClose={close}
      footer={
        <>
          <button
            type="button"
            className="ui-button ui-button--bordered"
            disabled={importing}
            onClick={close}
          >
            Cancel
          </button>
          <button
            type="button"
            className="ui-button ui-button--primary"
            disabled={!canImport}
            onClick={() => void apply()}
          >
            {importing
              ? 'Importing…'
              : `Import ${totalSelectedCount} item${totalSelectedCount === 1 ? '' : 's'}`}
          </button>
        </>
      }
    >
      <div className="import-modes" role="group" aria-label="Source selection">
        {PICKER_MODES.map(([key, label]) => (
          <button
            type="button"
            key={key}
            aria-pressed={pickerMode === key}
            className="ui-button ui-button--bordered"
            disabled={importing}
            onClick={() => {
              if (pickerMode !== key) {
                reset();
                setPickerMode(key);
              }
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <FilePicker
        mode={pickerMode}
        disabled={importing}
        onSelect={(files, nextMode) => void select(files, nextMode)}
        onError={(message) => {
          reset();
          setError(message);
        }}
      />
      {busy && (
        <div className="dialog-note dialog-note--info" role="status">
          Reading selection…
        </div>
      )}
      {error && (
        <div className="dialog-note dialog-note--error" role="alert">
          {error}
        </div>
      )}
      {storageWarning && (
        <div className="dialog-note" role="alert">
          {storageWarning}
        </div>
      )}
      {result && (
        <>
          <section className="dialog-section" aria-label="Selected files">
            <div className="import-summary">
              <span role="status">
                {totalSelectedCount}/{totalAvailableCount} selected ({result.files.length} source,{' '}
                {result.assets.length} asset{result.assets.length === 1 ? '' : 's'}) ·{' '}
                {result.ignoredCount} ignored · {formatByteSize(totalEligibleBytes)}
                {result.archiveName ? ` · ${result.archiveName}` : ''}
              </span>
              <div className="import-summary__actions">
                <button
                  type="button"
                  className="ui-button ui-button--bordered ui-button--small"
                  disabled={importing || selectedPaths.size === totalAvailableCount}
                  onClick={() =>
                    setSelectedPaths(
                      new Set([
                        ...result.files.map((file) => file.path),
                        ...result.assets.map((asset) => asset.path),
                      ]),
                    )
                  }
                >
                  Select all
                </button>
                <button
                  type="button"
                  className="ui-button ui-button--bordered ui-button--small"
                  disabled={importing || selectedPaths.size === 0}
                  onClick={() => setSelectedPaths(new Set())}
                >
                  Deselect all
                </button>
                <button
                  type="button"
                  className="ui-button ui-button--bordered ui-button--small"
                  disabled={importing}
                  onClick={reset}
                >
                  Clear
                </button>
              </div>
            </div>
            <ul className="import-candidates">
              {result.files.map((item) => {
                const Icon = LANGUAGE_ICONS[item.language];
                const checked = selectedPaths.has(item.path);
                const isConflict = mode === 'merge' && checked && existingPaths.has(item.path);
                return (
                  <li key={item.path} data-language={item.language} className="import-candidate">
                    <input
                      type="checkbox"
                      aria-label={`Select ${item.path}`}
                      checked={checked}
                      disabled={importing}
                      onChange={() => togglePath(item.path)}
                    />
                    <Icon size={14} aria-hidden="true" />
                    <span className="import-candidate__path" title={item.path}>
                      {item.path}
                      {isConflict ? ' (exists)' : ''}
                    </span>
                    <span className="import-candidate__lang">{LANGUAGE_LABEL[item.language]}</span>
                    <span className="import-candidate__size">
                      {formatByteSize(sizeOf(item.content, item.size))}
                    </span>
                    <button
                      type="button"
                      className="ui-button ui-button--icon"
                      disabled={importing}
                      aria-label={`Remove ${item.path}`}
                      onClick={() => remove(item.path)}
                    >
                      <X size={13} />
                    </button>
                  </li>
                );
              })}
              {result.assets.map((asset) => {
                const Icon = ASSET_ICONS[asset.category];
                const checked = selectedPaths.has(asset.path);
                const isConflict = mode === 'merge' && checked && existingPaths.has(asset.path);
                return (
                  <li key={asset.path} className="import-candidate">
                    <input
                      type="checkbox"
                      aria-label={`Select ${asset.path}`}
                      checked={checked}
                      disabled={importing}
                      onChange={() => togglePath(asset.path)}
                    />
                    <Icon size={14} aria-hidden="true" />
                    <span className="import-candidate__path" title={asset.path}>
                      {asset.path}
                      {isConflict ? ' (exists)' : ''}
                    </span>
                    <span className="import-candidate__lang">
                      {ASSET_CATEGORY_LABEL[asset.category]}
                    </span>
                    <span className="import-candidate__size">
                      {formatByteSize(asset.byteSize)}
                    </span>
                    <button
                      type="button"
                      className="ui-button ui-button--icon"
                      disabled={importing}
                      aria-label={`Remove ${asset.path}`}
                      onClick={() => remove(asset.path)}
                    >
                      <X size={13} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="dialog-section">
            <h3 className="dialog-section__title">Apply mode</h3>
            <div className="import-row">
              <span className="import-row__label">Action</span>
              <select
                className="ui-select"
                value={mode}
                disabled={importing}
                onChange={(event) => {
                  const next = event.target.value as ImportMode;
                  setMode(next);
                  setReplaceConfirmed(false);
                }}
              >
                <option value="new-project">Import as new project</option>
                {activeProject ? (
                  <>
                    <option value="merge">Add to current project ({activeProject.name})</option>
                    <option value="replace">Replace current project ({activeProject.name})</option>
                  </>
                ) : null}
              </select>
            </div>

            {mode === 'new-project' && (
              <div className="import-row">
                <label className="import-row__label" htmlFor="import-project-name">
                  Project name
                </label>
                <input
                  id="import-project-name"
                  className="ui-input"
                  value={projectName}
                  disabled={importing}
                  onChange={(event) => setProjectName(event.target.value)}
                />
              </div>
            )}

            {mode === 'merge' && conflicts.length > 0 && (
              <>
                <div className="import-row">
                  <span className="import-row__label">Conflicts ({conflicts.length})</span>
                  <select
                    className="ui-select"
                    value={conflict}
                    disabled={importing}
                    onChange={(event) => {
                      const next = event.target.value as ImportConflict;
                      setConflict(next);
                      setConflictDecisions({});
                    }}
                  >
                    <option value="skip">Keep existing items (all conflicts)</option>
                    <option value="overwrite">Replace existing items (all conflicts)</option>
                    <option value="rename">Rename imported items (all conflicts)</option>
                  </select>
                </div>
                {conflicts.length > 1 && (
                  <ul className="import-conflicts">
                    {conflicts.map((path) => (
                      <li key={path} className="import-conflict-row">
                        <span className="import-candidate__path" title={path}>
                          {path}
                        </span>
                        <select
                          className="ui-select"
                          aria-label={`Conflict action for ${path}`}
                          value={conflictDecisions[path] ?? conflict}
                          disabled={importing}
                          onChange={(event) =>
                            setConflictDecisions((prev) => ({
                              ...prev,
                              [path]: event.target.value as ImportConflict,
                            }))
                          }
                        >
                          <option value="skip">Keep existing</option>
                          <option value="overwrite">Replace existing</option>
                          <option value="rename">Rename imported</option>
                        </select>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            {hasRenameResolution && (
              <div className="dialog-note" role="note">
                Renamed imported items get a new path; references in HTML, CSS, or JS are not rewritten automatically.
              </div>
            )}

            {mode === 'replace' && (
              <div className="import-replace-box">
                <p className="dialog-note dialog-note--error" role="note">
                  Replace removes all {Object.keys(workspace.files).length} files and{' '}
                  {Object.keys(assets).length} assets from the current project.
                </p>
                <div className="import-replace-actions">
                  <label className="import-confirm-check">
                    <input
                      type="checkbox"
                      checked={replaceConfirmed}
                      disabled={importing}
                      onChange={(event) => setReplaceConfirmed(event.target.checked)}
                    />
                    <span>I understand current project files and assets will be replaced</span>
                  </label>
                  <button
                    type="button"
                    className="ui-button ui-button--bordered ui-button--small"
                    disabled={
                      importing ||
                      (Object.keys(workspace.files).length === 0 && Object.keys(assets).length === 0)
                    }
                    onClick={() => void exportBackup()}
                  >
                    Export current ZIP
                  </button>
                </div>
              </div>
            )}

            <div className="import-row">
              <span className="import-row__label">Entry page</span>
              <select
                className="ui-select"
                value={entryPath ?? ''}
                disabled={importing || htmlFiles.length === 0}
                onChange={(event) => setEntryPath(event.target.value || null)}
              >
                {htmlFiles.length === 0 ? <option value="">No HTML file selected</option> : null}
                {htmlFiles.map((file) => (
                  <option key={file.path} value={file.path}>
                    {file.path}
                  </option>
                ))}
              </select>
            </div>
            <p className="field__hint" role="status">
              {mode === 'new-project'
                ? 'Creates a separate saved project while keeping your existing projects untouched.'
                : mode === 'merge'
                  ? 'Existing project files and assets are preserved unless replaced above.'
                  : 'The current project will contain only the selected imported items.'}
            </p>
          </section>

          {result.warnings.length > 0 && (
            <section className="dialog-section">
              <h3 className="dialog-section__title">Warnings</h3>
              <ul className="import-warnings">
                {result.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </Dialog>
  );
}
