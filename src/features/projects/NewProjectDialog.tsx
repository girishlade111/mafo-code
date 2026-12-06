import { useState } from 'react';
import { FolderPlus } from 'lucide-react';
import { Dialog } from '@/components/Dialog';
import { exportProjectZip } from '@/services/archive/zip-export';
import { notify } from '@/stores/notification-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

interface NewProjectDialogProps {
  open: boolean;
  onClose: () => void;
}

export function NewProjectDialog({ open, onClose }: NewProjectDialogProps) {
  return open ? <NewProjectSession onClose={onClose} /> : null;
}

function NewProjectSession({ onClose }: { onClose: () => void }) {
  const createNewProject = useWorkspaceStore((state) => state.createNewProject);
  const [name, setName] = useState('Untitled Project');
  const [template, setTemplate] = useState<'starter' | 'blank'>('starter');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (busy) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a project name.');
      return;
    }
    setBusy(true);
    setError(null);
    const result = await createNewProject({ name: trimmed, template });
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? 'Could not create the project.');
      return;
    }
    notify('success', `Created project "${trimmed}".`);
    onClose();
  };

  const backupCurrent = async () => {
    try {
      const state = useWorkspaceStore.getState();
      const filename = await exportProjectZip(
        state.workspace,
        Object.values(state.assets),
        state.activeProject?.name,
      );
      notify('success', `Backup exported: ${filename}.`);
    } catch {
      notify('error', 'Could not export backup ZIP.');
    }
  };

  return (
    <Dialog
      open
      title="New project"
      description="Create an independent local project. Existing saved projects stay untouched."
      onClose={() => !busy && onClose()}
      footer={
        <>
          <button
            type="button"
            className="ui-button ui-button--bordered"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="ui-button ui-button--primary"
            disabled={busy || !name.trim()}
            onClick={() => void submit()}
          >
            <FolderPlus size={13} strokeWidth={1.8} aria-hidden="true" />
            {busy ? 'Creating…' : 'Create project'}
          </button>
        </>
      }
    >
      <div className="field field--stack">
        <label className="field__label" htmlFor="new-project-name">
          Project name
        </label>
        <input
          id="new-project-name"
          className="ui-input"
          value={name}
          autoFocus
          disabled={busy}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              void submit();
            }
          }}
        />
      </div>

      <div className="dialog-section">
        <h3 className="dialog-section__title">Template</h3>
        <div className="project-template-group" role="radiogroup" aria-label="Project template">
          <button
            type="button"
            role="radio"
            aria-checked={template === 'starter'}
            className={`project-template-card${template === 'starter' ? ' is-selected' : ''}`}
            disabled={busy}
            onClick={() => setTemplate('starter')}
          >
            <span className="project-template-card__title">Basic HTML/CSS/JS starter</span>
            <span className="project-template-card__desc">
              Starts with index.html, style.css, and script.js.
            </span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={template === 'blank'}
            className={`project-template-card${template === 'blank' ? ' is-selected' : ''}`}
            disabled={busy}
            onClick={() => setTemplate('blank')}
          >
            <span className="project-template-card__title">Blank project</span>
            <span className="project-template-card__desc">
              Starts empty so you can add files or import a site.
            </span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="dialog-section">
          <div className="dialog-note dialog-note--error" role="alert">
            {error}
          </div>
          <div style={{ marginTop: 8 }}>
            <button
              type="button"
              className="ui-button ui-button--bordered ui-button--small"
              onClick={() => void backupCurrent()}
            >
              Export current project ZIP
            </button>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
