import { useRef, useState } from 'react';
import { ArrowDownToLine, FileArchive, Folder } from 'lucide-react';
import { SUPPORTED_EXTENSIONS } from '@/services/project/project-paths';

export type ImportMode = 'files' | 'folder' | 'zip';
const labels = { files: 'Browse files', folder: 'Choose folder', zip: 'Choose ZIP archive' };
const icons = { files: ArrowDownToLine, folder: Folder, zip: FileArchive };
const ACCEPT_SOURCE_EXTENSIONS = SUPPORTED_EXTENSIONS.join(',');

export function FilePicker({
  mode,
  disabled,
  onSelect,
  onError,
}: {
  mode: ImportMode;
  disabled: boolean;
  onSelect: (files: File[], mode: ImportMode) => void;
  onError: (message: string) => void;
}) {
  const input = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const folderSupported = 'webkitdirectory' in HTMLInputElement.prototype;
  const Icon = icons[mode];
  return (
    <div
      className="import-picker"
      data-dragging={dragging}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
        if (!disabled) setDragging(true);
      }}
      onDragLeave={(event) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (disabled) return;
        const transfer = event.dataTransfer;
        if (Array.from(transfer.items).some((item) => item.webkitGetAsEntry?.()?.isDirectory)) {
          onError('Use Choose folder to import a directory, or import it as a ZIP archive.');
          return;
        }
        const files = Array.from(transfer.files);
        const archives = files.filter((file) => /\.zip$/i.test(file.name));
        if (archives.length && (archives.length !== 1 || files.length !== 1)) {
          onError('Drop one ZIP archive or a group of project files, not both.');
        } else if (files.length) {
          onSelect(files, archives.length ? 'zip' : 'files');
        } else {
          onError('No files were received. Use Browse files or Choose folder instead.');
        }
      }}
    >
      <Icon size={17} aria-hidden="true" />
      <span>
        {mode === 'folder'
          ? 'Select a project folder (HTML, CSS, JS, JSON, Markdown, and media assets)'
          : mode === 'zip'
            ? 'Drop a ZIP archive'
            : 'Drop source files or website assets (images, SVG, fonts, audio, video)'}
      </span>
      {mode === 'folder' && !folderSupported ? (
        <span role="status">
          Folder selection is unavailable in this browser. Use Files or ZIP archive instead.
        </span>
      ) : (
        <>
          <input
            key={mode}
            ref={(node) => {
              input.current = node;
              if (node && mode === 'folder') node.setAttribute('webkitdirectory', '');
            }}
            type="file"
            hidden
            multiple={mode !== 'zip'}
            accept={
              mode === 'zip'
                ? '.zip,application/zip,application/x-zip-compressed'
                : mode === 'files'
                  ? ACCEPT_SOURCE_EXTENSIONS
                  : undefined
            }
            disabled={disabled}
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = '';
              if (files.length) onSelect(files, mode);
            }}
          />
          <button
            type="button"
            className="ui-button ui-button--bordered"
            disabled={disabled}
            onClick={() => input.current?.click()}
          >
            {labels[mode]}
          </button>
        </>
      )}
    </div>
  );
}
