import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Braces, FileCode2, FileJson, FileText, Hash, X } from 'lucide-react';
import type {
  ImportConflict,
  ImportMode,
  ImportResult,
  ProjectLanguage,
} from '@/types';
import { LANGUAGE_LABEL } from '@/services/project/project-types';
import { parseSourceFiles, ZipImportError } from '@/services/archive/source-import';
import { parseProjectZip } from '@/services/archive/zip-import';
import { exportProjectZip } from '@/services/archive/zip-export';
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
  json: FileJson,
  markdown: FileText,
};

const formatSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;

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
  const [pickerMode, setPickerMode] = useState<PickerMode>('files');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<ImportMode>('merge');
  const [conflict, setConflict] = useState<ImportConflict>('skip');
  const [conflictDecisions, setConflictDecisions] = useState<Record<string, ImportConflict>>({});
  const [replaceConfirmed, setReplaceConfirmed] = useState(false);
  const [entryPath, setEntryPath] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
    setBusy(false);
  };

  const select = async (files: File[], nextMode: PickerMode) => {
    reset();
    setPickerMode(nextMode);
    setMode('merge');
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
      setResult(parsed);
      setSelectedPaths(new Set(parsed.files.map((item) => item.path)));
      setEntryPath(parsed.suggestedEntry);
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
    const nextSelected = new Set(selectedPaths);
    nextSelected.delete(path);
    const suggestedEntry = result.suggestedEntry === path ? null : result.suggestedEntry;
    setResult({ ...result, files, suggestedEntry });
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

  const existingPaths = useMemo(
    () => new Set(Object.values(workspace.files).map((file) => file.path)),
    [workspace.files],
  );

  const conflicts = useMemo(
    () =>
      mode === 'merge'
        ? selectedCandidates.filter((file) => existingPaths.has(file.path)).map((file) => file.path)
        : [],
    [mode, selectedCandidates, existingPaths],
  );

  const totalEligibleBytes = useMemo(
    () =>
      (result?.files ?? []).reduce(
        (sum, item) => sum + sizeOf(item.content, item.size),
        0,
      ),
    [result],
  );

  const hasRenameResolution =
    mode === 'merge' &&
    conflicts.some((path) => (conflictDecisions[path] ?? conflict) === 'rename');

  const htmlFiles = selectedCandidates.filter((file) => file.language === 'html');

  const exportBackup = async () => {
    try {
      const filename = await exportProjectZip(useWorkspaceStore.getState().workspace);
      notify('success', `Backup exported: ${filename}.`);
    } catch {
      notify('error', 'Could not export backup ZIP.');
    }
  };

  const apply = async () => {
    if (selectedCandidates.length === 0 || committing.current || busy) return;
    if (mode === 'replace' && !replaceConfirmed) return;
    committing.current = true;
    setImporting(true);
    const store = useWorkspaceStore.getState();
    const counts = store.applyImport(selectedCandidates, {
      mode,
      conflict,
      conflictDecisions,
      entryPath,
    });
    const ok = await store.saveNow({ explicit: true });
    if (counts.added + counts.updated === 0) {
      notify('warning', 'Nothing imported. Every file was skipped.');
    } else {
      const parts = [`${counts.added} added`, `${counts.updated} updated`];
      if (counts.renamed > 0) parts.push(`${counts.renamed} renamed`);
      if (counts.skipped > 0) parts.push(`${counts.skipped} skipped`);
      notify(
        ok ? 'success' : 'error',
        ok
          ? `Imported ${parts.join(', ')}.`
          : 'Files imported but could not be saved locally. Export a ZIP to keep them.',
      );
    }
    onClose();
  };

  const canImport =
    selectedCandidates.length > 0 &&
    !busy &&
    !importing &&
    (mode !== 'replace' || replaceConfirmed);

  return (
    <Dialog
      open
      title="Import project"
      description="Import files, a project folder, or a ZIP archive into the workspace."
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
            {importing ? 'Importing…' : `Import ${selectedCandidates.length} file${selectedCandidates.length === 1 ? '' : 's'}`}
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
      {result && (
        <>
          <section className="dialog-section" aria-label="Selected files">
            <div className="import-summary">
              <span role="status">
                {selectedCandidates.length}/{result.files.length} selected · {result.ignoredCount} ignored ·{' '}
                {formatSize(totalEligibleBytes)}
                {result.archiveName ? ` · ${result.archiveName}` : ''}
              </span>
              <div className="import-summary__actions">
                <button
                  type="button"
                  className="ui-button ui-button--bordered ui-button--small"
                  disabled={importing || selectedPaths.size === result.files.length}
                  onClick={() => setSelectedPaths(new Set(result.files.map((file) => file.path)))}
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
                      {formatSize(sizeOf(item.content, item.size))}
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
                <option value="merge">Add to current project</option>
                <option value="replace">Replace current project</option>
              </select>
            </div>

            {mode === 'merge' && conflicts.length > 0 && (
              <>
                <div className="import-row">
                  <span className="import-row__label">
                    Conflicts ({conflicts.length})
                  </span>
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
                    <option value="skip">Keep existing files (all conflicts)</option>
                    <option value="overwrite">Replace existing files (all conflicts)</option>
                    <option value="rename">Rename imported files (all conflicts)</option>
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
                Renamed imported files get a new path; references in HTML, CSS, or JS are not rewritten automatically.
              </div>
            )}

            {mode === 'replace' && (
              <div className="import-replace-box">
                <p className="dialog-note dialog-note--error" role="note">
                  Replace removes all {Object.keys(workspace.files).length} current files from the workspace.
                </p>
                <div className="import-replace-actions">
                  <label className="import-confirm-check">
                    <input
                      type="checkbox"
                      checked={replaceConfirmed}
                      disabled={importing}
                      onChange={(event) => setReplaceConfirmed(event.target.checked)}
                    />
                    <span>I understand current project files will be replaced</span>
                  </label>
                  <button
                    type="button"
                    className="ui-button ui-button--bordered ui-button--small"
                    disabled={importing || Object.keys(workspace.files).length === 0}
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
              {mode === 'merge'
                ? 'Existing workspace files are preserved unless replaced above.'
                : 'The workspace will contain only the selected imported files.'}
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
