import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardCopy,
  Download,
  Film,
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
import { downloadBlob } from '@/services/archive/zip-export';
import {
  maxBytesForAssetCategory,
  validateAssetSignature,
} from '@/services/archive/source-import';
import {
  classifyProjectAsset,
  normalizeProjectPath,
  projectBasename,
  SUPPORTED_ASSET_EXTENSIONS,
} from '@/services/project/project-paths';
import { ASSET_CATEGORY_LABEL } from '@/services/project/project-types';
import { runtimeAssetRegistry } from '@/services/runtime/asset-registry';
import { getAssetBlob } from '@/services/storage/asset-repository';
import { formatByteSize } from '@/services/storage/storage-stats';
import { notify } from '@/stores/notification-store';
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
  const assets = useWorkspaceStore((state) => state.assets);
  const addAssets = useWorkspaceStore((state) => state.addAssets);
  const replaceAssetFile = useWorkspaceStore((state) => state.replaceAssetFile);
  const renameAsset = useWorkspaceStore((state) => state.renameAsset);
  const deleteAsset = useWorkspaceStore((state) => state.deleteAsset);

  const [filter, setFilter] = useState<AssetFilter>('all');
  const [query, setQuery] = useState('');
  const [renaming, setRenaming] = useState<{ id: string; value: string } | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const addInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const assetList = useMemo(
    () => Object.values(assets).sort((a, b) => a.path.localeCompare(b.path)),
    [assets],
  );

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
        notify(
          'success',
          `Added ${result.added} asset${result.added === 1 ? '' : 's'}.`,
        );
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
      notify('info', `Deleted asset ${asset.path}.`);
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
          <span className="preview-toolbar__spacer" />
          <button type="button" className="ui-button ui-button--primary" onClick={onClose}>
            Done
          </button>
        </>
      }
    >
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
            Add images, SVGs, fonts, audio, or video files, or import a website folder or ZIP.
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
