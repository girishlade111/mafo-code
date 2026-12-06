import { useCallback, useEffect, useRef, useState } from 'react';
import { FileCode2, Hash, Braces, X } from 'lucide-react';
import type { ImportMapping, ImportResult, SourceFileId } from '@/types';
import { SOURCE_FILE_MAP } from '@/constants/files';
import { buildImportedSources, parseSourceFiles, ZipImportError } from '@/services/archive/source-import';
import { parseProjectZip } from '@/services/archive/zip-import';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { useSettingsStore } from '@/stores/settings-store';
import { notify } from '@/stores/notification-store';
import { Dialog } from '@/components/Dialog';
import { FilePicker, type ImportMode } from './FilePicker';

const IDS = ['html', 'css', 'js'] as const;
const MODES = [['files', 'Files'], ['folder', 'Folder'], ['zip', 'ZIP archive']] as const;
const ICONS = { html: FileCode2, css: Hash, js: Braces };
const KEEP: ImportMapping = { html: 'keep', css: 'keep', js: 'keep' };
const formatSize = (bytes: number) => bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;

interface ImportDialogProps { open: boolean; onClose: () => void }

export function ImportDialog({ open, onClose }: ImportDialogProps) {
  return open ? <ImportSession onClose={onClose} /> : null;
}

function ImportSession({ onClose }: Pick<ImportDialogProps, 'onClose'>) {
  const [mode, setMode] = useState<ImportMode>('files');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [mapping, setMapping] = useState<ImportMapping>(KEEP);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const committing = useRef(false);
  const sources = useWorkspaceStore((state) => state.sources);
  useEffect(() => () => request.current?.abort(), []);

  const reset = () => {
    request.current?.abort();
    setResult(null);
    setMapping(KEEP);
    setError(null);
    setBusy(false);
  };

  const select = async (files: File[], nextMode: ImportMode) => {
    reset();
    setMode(nextMode);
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
      setMapping({
        html: parsed.suggested.html ?? 'keep',
        css: parsed.suggested.css ?? 'keep',
        js: parsed.suggested.js ?? 'keep',
      });
    } catch (caught) {
      if (!controller.signal.aborted) setError(caught instanceof ZipImportError ? caught.message : 'Could not read the selection.');
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };

  const remove = (id: SourceFileId, path: string) => {
    if (!result) return;
    setResult({ ...result, candidates: { ...result.candidates, [id]: result.candidates[id].filter((item) => item.path !== path) } });
    if (mapping[id] === path) setMapping({ ...mapping, [id]: 'keep' });
  };

  const picked = IDS.filter((id) => result?.candidates[id].some((item) => item.path === mapping[id]));
  const changed = IDS.filter((id) => mapping[id] !== 'keep');
  const count = result ? IDS.reduce((total, id) => total + result.candidates[id].length, 0) : 0;
  const close = useCallback(() => { if (!committing.current) onClose(); }, [onClose]);

  const apply = async () => {
    if (!result || !picked.length || committing.current || busy) return;
    committing.current = true;
    setImporting(true);
    const partial = buildImportedSources(result, mapping);
    const save = useWorkspaceStore.getState().applySources(partial, { persist: true });
    if (changed.length === 1 && picked[0]) useSettingsStore.getState().update({ activeFile: picked[0] });
    const ok = await save;
    notify(ok ? 'success' : 'error', ok ? 'Imported sources saved locally.' : 'Sources imported but could not be saved locally. Export a ZIP to keep them.');
    onClose();
  };

  return (
    <Dialog open title="Import project" description="Import source files, a project folder, or a ZIP archive."
      wide onClose={close} footer={<>
        <button type="button" className="ui-button ui-button--bordered" disabled={importing} onClick={close}>Cancel</button>
        <button type="button" className="ui-button ui-button--primary" disabled={!picked.length || busy || importing}
          onClick={() => void apply()}>{importing ? 'Importing…' : 'Import files'}</button>
      </>}>
      <div className="import-modes" role="group" aria-label="Import mode">
        {MODES.map(([key, label]) => <button type="button" key={key} aria-pressed={mode === key}
          className="ui-button ui-button--bordered" disabled={importing}
          onClick={() => { if (mode !== key) { reset(); setMode(key); } }}>{label}</button>)}
      </div>
      <FilePicker mode={mode} disabled={importing} onSelect={(files, nextMode) => void select(files, nextMode)}
        onError={(message) => { reset(); setError(message); }} />
      {busy && <div className="dialog-note dialog-note--info" role="status">Reading selection…</div>}
      {error && <div className="dialog-note dialog-note--error" role="alert">{error}</div>}
      {result && <>
        <section className="dialog-section" aria-label="Selected files">
          <div className="import-summary">
            <span role="status">{count} supported files · {result.ignoredCount} ignored{mode === 'zip' ? ` · ${result.archiveName}` : ''}</span>
            <button type="button" className="ui-button ui-button--bordered" disabled={importing} onClick={reset}>Clear selection</button>
          </div>
          <ul className="import-candidates">
            {IDS.flatMap((id) => result.candidates[id].map((item) => {
              const Icon = ICONS[id];
              return <li key={item.path} data-language={id} className="import-candidate">
                <Icon size={14} aria-hidden="true" />
                <span className="import-candidate__path" title={item.path}>{item.path}</span>
                <span>{formatSize(item.size ?? new TextEncoder().encode(item.content).length)}</span>
                <span>Ready</span>
                <button type="button" className="ui-button ui-button--icon" disabled={importing}
                  aria-label={`Remove ${item.path}`} onClick={() => remove(id, item.path)}><X size={13} /></button>
              </li>;
            }))}
          </ul>
        </section>
        <section className="dialog-section">
          <h3 className="dialog-section__title">Source mapping</h3>
          {IDS.map((id) => <label key={id} className="import-row">
            <span className="import-row__label">{SOURCE_FILE_MAP[id].name}</span>
            <select className="ui-select" value={mapping[id]} disabled={importing}
              onChange={(event) => setMapping({ ...mapping, [id]: event.target.value })}>
              <option value="keep">Keep existing source</option>
              <option value="clear">Clear existing source (destructive)</option>
              {result.candidates[id].map((item) => <option key={item.path} value={item.path}>{item.path}</option>)}
            </select>
          </label>)}
          <p className="field__hint" role="status">
            {changed.some((id) => sources[id].length > 0)
              ? `Replaces existing content in ${changed.filter((id) => sources[id].length > 0).map((id) => SOURCE_FILE_MAP[id].name).join(', ')}. `
              : ''}Files set to keep remain unchanged.
          </p>
        </section>
        {result.warnings.length > 0 && <section className="dialog-section">
          <h3 className="dialog-section__title">Warnings</h3>
          <ul className="import-warnings">{result.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
        </section>}
      </>}
    </Dialog>
  );
}
