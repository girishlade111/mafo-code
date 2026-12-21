import { useMemo, useState } from 'react';
import { History, RotateCcw } from 'lucide-react';
import { Dialog } from '@/components/Dialog';
import { useHistoryStore } from '@/stores/history-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { notify } from '@/stores/notification-store';

interface FileHistoryDialogProps {
  open: boolean;
  fileId: string | null;
  onClose: () => void;
}

function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function FileHistoryDialog({ open, fileId, onClose }: FileHistoryDialogProps) {
  const snapshots = useHistoryStore((state) => state.snapshots);
  const setFileContent = useWorkspaceStore((state) => state.setFileContent);
  const file = useWorkspaceStore((state) =>
    fileId ? state.workspace.files[fileId] ?? null : null,
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const list = useMemo(() => (fileId ? snapshots[fileId] ?? [] : []), [snapshots, fileId]);
  const selected = list.find((item) => item.id === selectedId) ?? list[0] ?? null;

  if (!open || !file) return null;

  const restore = () => {
    if (!selected || !fileId) return;
    setFileContent(fileId, selected.content);
    notify('success', `Restored ${file.path} to the version from ${formatTimestamp(selected.savedAt)}.`);
    onClose();
  };

  return (
    <Dialog
      open
      wide
      title={`History: ${file.path}`}
      description="Saved versions of this file from this browser. Restoring replaces the current content."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ui-button ui-button--bordered" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="ui-button ui-button--primary"
            disabled={!selected || selected.content === file.content}
            onClick={restore}
          >
            <RotateCcw size={13} strokeWidth={1.8} aria-hidden="true" />
            Restore this version
          </button>
        </>
      }
    >
      {list.length === 0 ? (
        <div className="dialog-note">
          <History size={14} strokeWidth={1.8} aria-hidden="true" />
          No saved versions yet. Versions are recorded each time the project is saved.
        </div>
      ) : (
        <div className="history-grid">
          <ul className="history-list" role="listbox" aria-label="Saved versions">
            {list.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected?.id === item.id}
                  className={`history-list__item${selected?.id === item.id ? ' is-active' : ''}`}
                  onClick={() => setSelectedId(item.id)}
                >
                  <span className="history-list__time">{formatTimestamp(item.savedAt)}</span>
                  <span className="history-list__meta">{formatBytes(item.byteSize)}</span>
                </button>
              </li>
            ))}
          </ul>
          <pre className="history-preview" aria-label="Version preview">
            {selected?.content ?? ''}
          </pre>
        </div>
      )}
    </Dialog>
  );
}
