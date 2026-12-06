import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardCopy,
  Download,
  Film,
  FolderSearch,
  Image,
  Music,
  Pencil,
  Plus,
  RefreshCw,
  Shapes,
  Trash2,
  Type,
} from 'lucide-react';
import { Dialog } from '@/components/Dialog';
import { FilePicker, type ImportMode as PickerMode } from '@/features/archive/FilePicker';
import { downloadBlob } from '@/services/archive/zip-export';
import {
  maxBytesForAssetCategory,
  parseSourceFiles,
  validateAssetSignature,
  ZipImportError,
} from '@/services/archive/source-import';
import { parseProjectZip } from '@/services/archive/zip-import';
import {
  classifyProjectAsset,
  normalizeProjectPath,
  projectBasename,
  SUPPORTED_ASSET_EXTENSIONS,
} from '@/services/project/project-paths';
import { ASSET_CATEGORY_LABEL } from '@/services/project/project-types';
import { runtimeAssetRegistry } from '@/services/runtime/asset-registry';
import { collectWorkspaceReferencedAssets } from '@/services/runtime/document-builder';
import { getAssetBlob } from '@/services/storage/asset-repository';
import { formatByteSize } from '@/services/storage/storage-stats';
import { notify } from '@/stores/notification-store';
import { useRuntimeStore } from '@/stores/runtime-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import type { AssetCategory, ImportAssetCandidate, ProjectAssetMeta } from '@/types';

type AssetFilter = 'all' | AssetCategory;

const FILTER_TABS: Array<{ id: AssetFilter; label: string }> = [
  { id: 'all', label: 'All assets' },
  { id: 'image', label: 'Images' },
  { id: 'svg', label: 'SVG' },
  { id: 'font', label: 'Fonts' },
  { id: 'video', label: 'Video' },
  { id: 'audio', label: 'Audio' },
];

const CATEGORY_ICON: Record<AssetCategory, typeof Image> = {
  image: Image,
  svg: Shapes,
  font: Type,
  video: Film,
  audio: Music,
};

function AssetThumbnail({ asset }: { asset: ProjectAssetMeta }) {
  const [url, setUrl] = useState<string | null>(null);
  const canPreviewImage = asset.category === 'image' || asset.category === 'svg';
  const Icon = CATEGORY_ICON[asset.category];

  useEffect(() => {
    if (!canPreviewImage) return undefined;
    let active = true;
    void runtimeAssetRegistry.acquireHostUrl(asset).then((resolved) => {
      if (active) setUrl(resolved);
    });
    return () => {
      active = false;
    };
  }, [asset, canPreviewImage]);

  if (canPreviewImage && url) {
    // Untrusted SVGs are strictly rendered inside <img>, never injected via dangerouslySetInnerHTML.
    return (
      <div className="asset-thumb">
        <img src={url} alt={asset.path} />
      </div>
    );
  }
  return (
    <div className="asset-thumb asset-thumb--icon" aria-hidden="true">
      <Icon size={15} strokeWidth={1.7} />
    </div>
  );
}

interface AssetsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AssetsDialog({ open, onClose }: AssetsDialogProps) {
  return open ? <AssetsSession onClose={onClose} /> : null;
}

function AssetsSession({ onClose }: { onClose: () => void }) {
  const workspace = useWorkspaceStore((state) => state.workspace);
  const assets = useWorkspaceStore((state) => state.assets);
  const addAssets = useWorkspaceStore((state) => state.addAssets);
  const replaceAssetFile = useWorkspaceStore((state) => state.replaceAssetFile);
  const renameAsset = useWorkspaceStore((state) => state.renameAsset);
  const deleteAsset = useWorkspaceStore((state) => state.deleteAsset);
  const requestRestart = useRuntimeStore((state) => state.requestRestart);

  const [filter, setFilter] = useState<AssetFilter>('all');
  const [query, setQuery] = useState('');
  const [renaming, setRenaming] = useState<{ id: string; value: string } | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState<PickerMode>('folder');
  const [recoveryCandidates, setRecoveryCandidates] = useState<ImportAssetCandidate[] | null>(null);
  const [replaceExistingOnRecover, setReplaceExistingOnRecover] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const addInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const recoveryAbortRef = useRef<AbortController | null>(null);

  useEffect(() => () => recoveryAbortRef.current?.abort(), []);

  const assetList = useMemo(
    () => Object.values(assets).sort((a, b) => a.path.localeCompare(b.path)),
    [assets],
  );

  const existingAssetPaths = useMemo(
    () => new Set(assetList.map((a) => a.path)),
    [assetList],
  );

  const missingReferencedPaths = useMemo(() => {
    const referenced = collectWorkspaceReferencedAssets(workspace);
    return [...referenced].filter((path) => !existingAssetPaths.has(path)).sort();
  }, [workspace, existingAssetPaths]);

  const missingSet = useMemo(() => new Set(missingReferencedPaths), [missingReferencedPaths]);

  const recoverySummary = useMemo(() => {
    if (!recoveryCandidates) return null;
    const matchedMissing = recoveryCandidates.filter((a) => missingSet.has(a.path));
    const existingCount = recoveryCandidates.filter((a) => existingAssetPaths.has(a.path)).length;
    const toImport = replaceExistingOnRecover
      ? recoveryCandidates
      : recoveryCandidates.filter((a) => !existingAssetPaths.has(a.path));
    return {
      totalFound: recoveryCandidates.length,
      matchedMissingCount: matchedMissing.length,
      existingCount,
      toImportCount: toImport.length,
      toImport,
    };
  }, [recoveryCandidates, missingSet, existingAssetPaths, replaceExistingOnRecover]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assetList.filter((item) => {
      if (filter !== 'all' && item.category !== filter) return false;
      if (!q) return true;
      return item.path.toLowerCase().includes(q) || item.name.toLowerCase().includes(q);
    });
  }, [assetList, filter, query]);

  const handleAddFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setBusy(true);
    setError(null);
    const candidates: ImportAssetCandidate[] = [];
    const skipped: string[] = [];

    try {
      for (const file of files) {
        const spec = classifyProjectAsset(file.name);
        if (!spec) {
          skipped.push(`${file.name} (unsupported extension)`);
          continue;
        }
        const limit = maxBytesForAssetCategory(spec.category);
        if (file.size > limit) {
          skipped.push(`${file.name} (exceeds size limit)`);
          continue;
        }
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (!validateAssetSignature(bytes, file.name)) {
          skipped.push(`${file.name} (invalid signature)`);
          continue;
        }
        const folderPrefix =
          spec.category === 'font'
            ? 'assets/fonts'
            : spec.category === 'video'
              ? 'assets/video'
              : spec.category === 'audio'
                ? 'assets/audio'
                : 'assets/images';
        const path = normalizeProjectPath(`${folderPrefix}/${projectBasename(file.name)}`);
        candidates.push({
          path,
          name: projectBasename(path),
          category: spec.category,
          mimeType: spec.mimeType,
          byteSize: bytes.byteLength,
          blob: new Blob([bytes], { type: spec.mimeType }),
          origin: 'file',
        });
      }

      if (candidates.length > 0) {
        const result = await addAssets(candidates, { conflict: 'rename' });
        requestRestart();
        notify('success', `Added ${result.added} asset${result.added === 1 ? '' : 's'}.`);
      }
      if (skipped.length > 0) {
        setError(`Skipped: ${skipped.join(', ')}.`);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not add assets.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecoverySelect = async (files: File[], mode: PickerMode) => {
    recoveryAbortRef.current?.abort();
    const controller = new AbortController();
    recoveryAbortRef.current = controller;
    setRecoveryMode(mode);
    setBusy(true);
    setError(null);
    setRecoveryCandidates(null);
    try {
      const first = files[0];
      if (!first) return;
      const parsed =
        mode === 'zip'
          ? await parseProjectZip(first, controller.signal)
          : await parseSourceFiles(files, mode === 'folder', controller.signal);
      if (controller.signal.aborted) return;
      if (parsed.assets.length === 0) {
        setError('No supported SVG, image, font, audio, or video assets were found in the selection.');
        return;
      }
      setRecoveryCandidates(parsed.assets);
    } catch (caught) {
      if (!controller.signal.aborted) {
        setError(caught instanceof ZipImportError ? caught.message : 'Could not scan selection for assets.');
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };

  const applyMissingAssetRecovery = async () => {
    if (!recoverySummary || recoverySummary.toImportCount === 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await addAssets(recoverySummary.toImport, {
        conflict: replaceExistingOnRecover ? 'overwrite' : 'skip',
      });
      requestRestart();
      notify(
        'success',
        `Recovered ${result.added + result.updated} asset${result.added + result.updated === 1 ? '' : 's'} (${recoverySummary.matchedMissingCount} matched missing references). Source files preserved.`,
      );
      setRecoveryCandidates(null);
      setRecoveryOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save recovered assets.');
    } finally {
      setBusy(false);
    }
  };

  const handleReplace = async (file: File) => {
    if (!replaceTargetId) return;
    const target = assets[replaceTargetId];
    setReplaceTargetId(null);
    if (!target) return;
    setBusy(true);
    setError(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!validateAssetSignature(bytes, target.path)) {
        setError(`Replacement file does not match valid ${target.category} signature.`);
        return;
      }
      await replaceAssetFile(target.id, new File([bytes], target.name, { type: target.mimeType }));
      requestRestart();
      notify('success', `Replaced ${target.path}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not replace asset.');
    } finally {
      setBusy(false);
    }
  };

  const handleRenameSubmit = async () => {
    if (!renaming || busy) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await renameAsset(renaming.id, renaming.value);
      setRenaming(null);
      requestRestart();
      notify('success', `Renamed asset to ${updated.path}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not rename asset.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyPath = async (asset: ProjectAssetMeta) => {
    try {
      await navigator.clipboard.writeText(asset.path);
      notify('info', `Copied path: ${asset.path}`);
    } catch {
      notify('warning', `Relative path: ${asset.path}`);
    }
  };

  const handleDownload = async (asset: ProjectAssetMeta) => {
    const blob = await getAssetBlob(asset.id);
    if (!blob) {
      notify('error', 'Asset bytes could not be loaded.');
      return;
    }
    downloadBlob(blob, asset.name);
  };

  const handleDelete = async (asset: ProjectAssetMeta) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteAsset(asset.id);
      requestRestart();
      notify('info', `Deleted asset ${asset.path}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete asset.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      title="Project assets"
      description="Manage local images, SVG graphics, fonts, audio, and video files in the active project."
      wide
      onClose={() => !busy && onClose()}
      footer={
        <>
          <input
            ref={addInputRef}
            type="file"
            hidden
            multiple
            accept={SUPPORTED_ASSET_EXTENSIONS.join(',')}
            onChange={(event) => {
              const list = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = '';
              void handleAddFiles(list);
            }}
          />
          <input
            ref={replaceInputRef}
            type="file"
            hidden
            accept={SUPPORTED_ASSET_EXTENSIONS.join(',')}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file) void handleReplace(file);
            }}
          />
          <button
            type="button"
            className="ui-button ui-button--bordered"
            disabled={busy}
            onClick={() => addInputRef.current?.click()}
          >
            <Plus size={13} strokeWidth={1.8} aria-hidden="true" />
            Add assets
          </button>
          <button
            type="button"
            className={`ui-button ui-button--bordered${recoveryOpen ? ' is-active' : ''}`}
            disabled={busy}
            onClick={() => {
              setRecoveryOpen((v) => !v);
              setRecoveryCandidates(null);
              setError(null);
            }}
          >
            <FolderSearch size={13} strokeWidth={1.8} aria-hidden="true" />
            Import missing assets
          </button>
          <span className="preview-toolbar__spacer" />
          <button type="button" className="ui-button ui-button--primary" onClick={onClose}>
            Done
          </button>
        </>
      }
    >
      {missingReferencedPaths.length > 0 && !recoveryOpen ? (
        <div className="dialog-note" role="status" style={{ marginBottom: 10 }}>
          <div>
            {missingReferencedPaths.length} referenced asset
            {missingReferencedPaths.length === 1 ? ' is' : 's are'} missing from project storage
            (for example: <code>{missingReferencedPaths[0]}</code>). Edited source files will stay
            untouched when importing missing assets.
          </div>
          <div style={{ marginTop: 8 }}>
            <button
              type="button"
              className="ui-button ui-button--bordered ui-button--small"
              onClick={() => setRecoveryOpen(true)}
            >
              <FolderSearch size={12} strokeWidth={1.8} aria-hidden="true" />
              Import missing assets from folder or ZIP
            </button>
          </div>
        </div>
      ) : null}

      {recoveryOpen ? (
        <section
          className="storage-summary"
          aria-label="Import missing assets"
          style={{ marginBottom: 12 }}
        >
          <div className="storage-summary__row">
            <span className="storage-summary__label">
              Recover missing project assets (preserves all edited source files)
            </span>
            <div className="import-modes" role="group" aria-label="Recovery source">
              {(
                [
                  ['folder', 'Folder'],
                  ['zip', 'ZIP'],
                  ['files', 'Files'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={recoveryMode === key}
                  className="ui-button ui-button--bordered ui-button--small"
                  disabled={busy}
                  onClick={() => {
                    setRecoveryMode(key);
                    setRecoveryCandidates(null);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <FilePicker
            mode={recoveryMode}
            disabled={busy}
            onSelect={(files, mode) => void handleRecoverySelect(files, mode)}
            onError={(msg) => setError(msg)}
          />

          {recoverySummary ? (
            <div className="dialog-note dialog-note--info" role="status">
              <div>
                Found {recoverySummary.totalFound} asset
                {recoverySummary.totalFound === 1 ? '' : 's'}:{' '}
                {recoverySummary.matchedMissingCount} match missing project references,{' '}
                {recoverySummary.existingCount} already present.
              </div>
              <div className="import-replace-actions" style={{ marginTop: 8 }}>
                <label className="import-confirm-check">
                  <input
                    type="checkbox"
                    checked={replaceExistingOnRecover}
                    disabled={busy}
                    onChange={(event) => setReplaceExistingOnRecover(event.target.checked)}
                  />
                  <span>Replace existing assets</span>
                </label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="ui-button ui-button--bordered ui-button--small"
                    disabled={busy}
                    onClick={() => {
                      setRecoveryCandidates(null);
                      setRecoveryOpen(false);
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="ui-button ui-button--bordered ui-button--small"
                    disabled={busy || recoverySummary.toImportCount === 0}
                    onClick={() => void applyMissingAssetRecovery()}
                  >
                    Import {recoverySummary.toImportCount} asset
                    {recoverySummary.toImportCount === 1 ? '' : 's'}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="assets-toolbar">
        <input
          type="search"
          className="ui-input"
          aria-label="Search assets"
          placeholder="Search assets..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="assets-filters" role="group" aria-label="Asset category filter">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`filter-chip${filter === tab.id ? ' is-active' : ''}`}
              aria-pressed={filter === tab.id}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="dialog-note dialog-note--error" role="alert" style={{ marginTop: 10 }}>
          {error}
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className="panel-empty" style={{ padding: 28 }}>
          <span className="panel-empty__title">
            {assetList.length === 0 ? 'No project assets yet' : 'No matching assets'}
          </span>
          <span>
            Add images, SVGs, fonts, audio, or video files, or recover them from a folder or ZIP.
          </span>
        </div>
      ) : (
        <ul className="assets-list">
          {visible.map((asset) => {
            const isRenaming = renaming?.id === asset.id;
            return (
              <li key={asset.id} className="asset-row">
                <AssetThumbnail asset={asset} />
                <div className="asset-row__main">
                  {isRenaming ? (
                    <div className="project-row__rename">
                      <input
                        className="ui-input"
                        aria-label="Asset relative path"
                        value={renaming.value}
                        autoFocus
                        onChange={(event) =>
                          setRenaming({ id: asset.id, value: event.target.value })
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
                    <div className="asset-row__name" title={asset.path}>
                      {asset.path}
                    </div>
                  )}
                  <div className="asset-row__meta">
                    {ASSET_CATEGORY_LABEL[asset.category]} · {asset.mimeType} ·{' '}
                    {formatByteSize(asset.byteSize)}
                  </div>
                </div>
                <div className="asset-row__actions">
                  <button
                    type="button"
                    className="ui-button ui-button--icon ui-button--small"
                    aria-label={`Copy path for ${asset.path}`}
                    data-tooltip="Copy relative path"
                    onClick={() => void handleCopyPath(asset)}
                  >
                    <ClipboardCopy size={12} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    className="ui-button ui-button--icon ui-button--small"
                    disabled={busy}
                    aria-label={`Replace ${asset.path}`}
                    data-tooltip="Replace asset"
                    onClick={() => {
                      setReplaceTargetId(asset.id);
                      replaceInputRef.current?.click();
                    }}
                  >
                    <RefreshCw size={12} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    className="ui-button ui-button--icon ui-button--small"
                    disabled={busy}
                    aria-label={`Rename ${asset.path}`}
                    data-tooltip="Rename path"
                    onClick={() => setRenaming({ id: asset.id, value: asset.path })}
                  >
                    <Pencil size={12} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    className="ui-button ui-button--icon ui-button--small"
                    aria-label={`Download ${asset.path}`}
                    data-tooltip="Download"
                    onClick={() => void handleDownload(asset)}
                  >
                    <Download size={12} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    className="ui-button ui-button--icon ui-button--small ui-button--danger"
                    disabled={busy}
                    aria-label={`Delete ${asset.path}`}
                    data-tooltip="Delete"
                    onClick={() => void handleDelete(asset)}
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
