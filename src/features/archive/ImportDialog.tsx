import { useCallback, useEffect, useRef, useState } from 'react';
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

function sizeOf(path: string, content: string, size?: number): number {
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
  const [pickerMode, setPickerMode] = useState<PickerMode>('files');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [mode, setMode] = useState<ImportMode>('merge');
  const [conflict, setConflict] = useState<ImportConflict>('overwrite');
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
    setEntryPath(null);
    setError(null);
    setBusy(false);
  };

  const select = async (files: File[], nextMode: PickerMode) => {
    reset();
    setPickerMode(nextMode);
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    try {
      const first = files[0];
      if (!first) return;
      const parsed = nextMode === 'zip'
        ? await parseProjectZip(first, controller.signal)
        : await parseSourceFiles(files, nextMode === 'folder', controller.signal);
      if (controller.signal.aborted) return;
      setResult(parsed);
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
    const suggestedEntry =
      result.suggestedEntry === path ? null : result.suggestedEntry;
    setResult({ ...result, files, suggestedEntry });
    if (entryPath === path) setEntryPath(suggestedEntry);
  };

  const close = useCallback(() => {
    if (!committing.current) onClose();
  }, [onClose]);

  const htmlFiles = result?.files.filter((file) => file.language === 'html') ?? [];

  const apply = async () => {
    if (!result || result.files.length === 0 || committing.current || busy) return;
    committing.current = true;
    setImporting(true);
    const store = useWorkspaceStore.getState();
    const counts = store.applyImport(result.files, { mode, conflict, entryPath });
    const ok = await store.saveNow({ explicit: true });
    if (counts.added + counts.updated === 0) {
      notify('warning', 'Nothing imported. Every file was skipped.');
    } else {
      notify(
        ok ? 'success' : 'error',
        ok
          ? `Imported ${counts.added} added, ${counts.updated} updated${counts.skipped > 0 ? `, ${counts.skipped} skipped` : ''}.`
          : 'Files imported but could not be saved locally. Export a ZIP to keep them.',
      );
    }
    onClose();
  };

  return (
    <Dialog
      open
      title="Import project"
      description="Import files, a project folder, or a ZIP archive into the workspace."
      wide
      onClose={close}
      footer={
        <>
          <button type="button" className="ui-button ui-button--bordered" disabled={importing} onClick={close}>
            Cancel
          </button>
          <button
            type="button"
            className="ui-button ui-button--primary"
            disabled={!result || result.files.length === 0 || busy || importing}
            onClick={() => void apply()}
          >
            {importing ? 'Importing…' : 'Import files'}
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
                {result.files.length} supported files · {result.ignoredCount} ignored
                {result.archiveName ? ` · ${result.archiveName}` : ''}
              </span>
              <button type="button" className="ui-button ui-button--bordered" disabled={importing} onClick={reset}>
                Clear selection
              </button>
            </div>
            <ul className="import-candidates">
              {result.files.map((item) => {
                const Icon = LANGUAGE_ICONS[item.language];
                return (
                  <li key={item.path} data-language={item.language} className="import-candidate">
                    <Icon size={14} aria-hidden="true" />
                    <span className="import-candidate__path" title={item.path}>
                      {item.path}
                    </span>
                    <span>{LANGUAGE_LABEL[item.language]}</span>
                    <span>{formatSize(sizeOf(item.path, item.content, item.size))}</span>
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
              <span className="import-row__label">Workspace</span>
              <select
                className="ui-select"
                value={mode}
                disabled={importing}
                onChange={(event) => setMode(event.target.value as ImportMode)}
              >
                <option value="merge">Merge into current workspace</option>
                <option value="replace">Replace workspace</option>
              </select>
            </div>
            {mode === 'merge' && (
              <div className="import-row">
                <span className="import-row__label">Same-path files</span>
                <select
                  className="ui-select"
                  value={conflict}
                  disabled={importing}
                  onChange={(event) => setConflict(event.target.value as ImportConflict)}
                >
                  <option value="overwrite">Overwrite existing files</option>
                  <option value="skip">Skip existing files</option>
                </select>
              </div>
            )}
            {mode === 'replace' && (
              <p className="dialog-note" role="note">
                Replace removes every current file from the workspace. Export a backup first if you
                need the current code.
              </p>
            )}
            <div className="import-row">
              <span className="import-row__label">Entry page</span>
              <select
                className="ui-select"
                value={entryPath ?? ''}
                disabled={importing || htmlFiles.length === 0}
                onChange={(event) => setEntryPath(event.target.value || null)}
              >
                {htmlFiles.length === 0 ? <option value="">No HTML file</option> : null}
                {htmlFiles.map((file) => (
                  <option key={file.path} value={file.path}>
                    {file.path}
                  </option>
                ))}
              </select>
            </div>
            <p className="field__hint" role="status">
              {mode === 'merge'
                ? 'Files keep their paths. Existing paths follow the choice above.'
                : 'The workspace will contain only the selected files.'}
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
