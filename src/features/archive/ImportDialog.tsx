import { useEffect, useState } from 'react';
import { FileArchive, FileCode2, Hash, Braces } from 'lucide-react';
import type { ImportMapping, ImportResult, SourceFileId } from '@/types';
import { SOURCE_FILE_MAP } from '@/constants/files';
import {
  buildImportedSources,
  parseProjectZip,
  ZipImportError,
} from '@/services/archive/zip-import';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { notify } from '@/stores/notification-store';
import { Dialog } from '@/components/Dialog';

const FILE_ICONS = {
  html: FileCode2,
  css: Hash,
  js: Braces,
} as const;

const EMPTY_MAPPING: ImportMapping = { html: 'keep', css: 'keep', js: 'keep' };

interface ImportDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ImportDialog({ open, onClose }: ImportDialogProps) {
  const applySources = useWorkspaceStore((state) => state.applySources);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [mapping, setMapping] = useState<ImportMapping>(EMPTY_MAPPING);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (open) return;
    setResult(null);
    setMapping(EMPTY_MAPPING);
    setError(null);
    setBusy(false);
    setImporting(false);
  }, [open]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const parsed = await parseProjectZip(file);
      setResult(parsed);
      setMapping({
        html: parsed.suggested.html ?? 'keep',
        css: parsed.suggested.css ?? 'keep',
        js: parsed.suggested.js ?? 'keep',
      });
    } catch (caught) {
      setError(
        caught instanceof ZipImportError || caught instanceof Error
          ? caught.message
          : 'The archive could not be imported.',
      );
    } finally {
      setBusy(false);
    }
  };

  const applyImport = async () => {
    if (!result || importing) return;
    setImporting(true);
    const partial = buildImportedSources(result, mapping);
    const changed = Object.keys(partial).length;
    if (changed === 0) {
      notify('info', 'Nothing was imported because every file was set to keep.');
      setImporting(false);
      onClose();
      return;
    }
    const ok = await applySources(partial, { persist: true });
    setImporting(false);
    if (!ok) {
      notify('error', 'Files were loaded but could not be saved locally.');
      onClose();
      return;
    }
    const importedCount = Object.values(mapping).filter(
      (value) => value !== 'keep' && value !== 'clear',
    ).length;
    notify('success', `Imported ${importedCount} file${importedCount === 1 ? '' : 's'} from ZIP.`);
    onClose();
  };

  return (
    <Dialog
      open={open}
      title="Import project"
      description="Choose a ZIP archive. Only HTML, CSS, and JavaScript files are read."
      wide
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ui-button ui-button--bordered" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="ui-button ui-button--primary"
            disabled={!result || importing}
            onClick={() => void applyImport()}
          >
            {importing ? 'Importing…' : 'Import files'}
          </button>
        </>
      }
    >
      <div className="field field--stack">
        <label className="field__label" htmlFor="import-archive">
          Archive
        </label>
        <input
          id="import-archive"
          className="ui-input"
          type="file"
          accept=".zip,application/zip"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            void handleFile(file);
            event.target.value = '';
          }}
        />
        <span className="field__hint">
          <FileArchive size={11} strokeWidth={1.8} aria-hidden="true" /> Maximum compressed size 15 MB,
          up to 600 entries, 2 MB per source file. Unsafe paths are ignored.
        </span>
      </div>

      {busy ? <div className="dialog-note dialog-note--info">Reading archive…</div> : null}

      {error ? <div className="dialog-note dialog-note--error">{error}</div> : null}

      {result ? (
        <>
          <div className="dialog-note dialog-note--info">
            {result.archiveName}: {result.ignoredCount} unrelated file
            {result.ignoredCount === 1 ? '' : 's'} ignored.
          </div>

          <section className="dialog-section">
            <h3 className="dialog-section__title">Map archive files</h3>
            {(['html', 'css', 'js'] as SourceFileId[]).map((id) => {
              const Icon = FILE_ICONS[id];
              const candidates = result.candidates[id];
              return (
                <div className="import-row" key={id}>
                  <span className="import-row__label">
                    <Icon size={13} strokeWidth={1.8} aria-hidden="true" />
                    {SOURCE_FILE_MAP[id].name}
                  </span>
                  <select
                    className="ui-select"
                    aria-label={`Source for ${SOURCE_FILE_MAP[id].name}`}
                    value={mapping[id]}
                    onChange={(event) =>
                      setMapping((current) => ({ ...current, [id]: event.target.value }))
                    }
                  >
                    <option value="keep">Keep current file</option>
                    <option value="clear">Replace with empty file</option>
                    {candidates.map((candidate) => (
                      <option key={candidate.path} value={candidate.path}>
                        {candidate.path}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
            <p className="field__hint">
              Local references in the imported HTML are rewritten to style.css and script.js when
              those files are mapped.
            </p>
          </section>

          {result.warnings.length > 0 ? (
            <section className="dialog-section">
              <h3 className="dialog-section__title">Warnings</h3>
              <ul className="import-warnings">
                {result.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      ) : null}
    </Dialog>
  );
}
