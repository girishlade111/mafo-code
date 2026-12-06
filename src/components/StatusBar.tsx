import { AlertTriangle, CheckCircle2, Keyboard, Loader2, CircleAlert } from 'lucide-react';
import { APP_VERSION } from '@/constants/presets';
import { LANGUAGE_LABEL } from '@/services/project/project-types';
import { useDiagnosticsStore, selectErrorCount, selectWarningCount } from '@/stores/diagnostics-store';
import { useEditorStore } from '@/stores/editor-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import type { SaveStatus } from '@/types';

const SAVE_LABEL: Record<SaveStatus, string> = {
  loading: 'Loading',
  saved: 'Saved locally',
  saving: 'Saving',
  error: 'Save failed',
  unavailable: 'Storage unavailable',
  idle: 'Not saved yet',
};

interface StatusBarProps {
  onOpenShortcuts: () => void;
}

export function StatusBar({ onOpenShortcuts }: StatusBarProps) {
  const saveStatus = useWorkspaceStore((state) => state.saveStatus);
  const workspace = useWorkspaceStore((state) => state.workspace);
  const position = useEditorStore((state) => state.position);
  const errorCount = useDiagnosticsStore(selectErrorCount);
  const warningCount = useDiagnosticsStore(selectWarningCount);
  const update = useSettingsStore((state) => state.update);

  const activeFile = workspace.activeFileId ? workspace.files[workspace.activeFileId] ?? null : null;
  const languageLabel = activeFile ? LANGUAGE_LABEL[activeFile.language] : 'No file';
  const bytes = activeFile ? new TextEncoder().encode(activeFile.content).length : 0;

  return (
    <footer className="statusbar" aria-label="Status bar">
      <div className="statusbar__group">
        <span
          className="statusbar__item"
          data-tone={
            saveStatus === 'error'
              ? 'error'
              : saveStatus === 'saved'
                ? 'success'
                : saveStatus === 'unavailable'
                  ? 'warning'
                  : undefined
          }
        >
          {saveStatus === 'saving' || saveStatus === 'loading' ? (
            <Loader2 size={11} strokeWidth={2} aria-hidden="true" />
          ) : saveStatus === 'error' || saveStatus === 'unavailable' ? (
            <AlertTriangle size={11} strokeWidth={2} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={11} strokeWidth={2} aria-hidden="true" />
          )}
          {SAVE_LABEL[saveStatus]}
        </span>
      </div>

      <div className="statusbar__group statusbar__group--right">
        <span className="statusbar__item statusbar__item--secondary">
          Ln {position.line}, Col {position.column}
        </span>
        <span className="statusbar__separator" aria-hidden="true" />
        <span className="statusbar__item" title={activeFile?.path}>
          {languageLabel}
        </span>
        <span className="statusbar__separator" aria-hidden="true" />
        <span className="statusbar__item statusbar__item--secondary">
          {bytes.toLocaleString()} B
        </span>
        <button
          type="button"
          className="statusbar__item statusbar__item--button"
          data-tone={errorCount > 0 ? 'error' : warningCount > 0 ? 'warning' : undefined}
          aria-label={`Show problems: ${errorCount} errors, ${warningCount} warnings`}
          onClick={() => update({ panelOpen: true, panelTab: 'problems' })}
        >
          <CircleAlert size={11} strokeWidth={2} aria-hidden="true" />
          {errorCount} error{errorCount === 1 ? '' : 's'} · {warningCount} warning
          {warningCount === 1 ? '' : 's'}
        </button>
        <span className="statusbar__separator" aria-hidden="true" />
        <button
          type="button"
          className="statusbar__item statusbar__item--button statusbar__item--optional"
          aria-label="Show keyboard shortcuts"
          onClick={onOpenShortcuts}
        >
          <Keyboard size={11} strokeWidth={2} aria-hidden="true" />
          Shortcuts
        </button>
        <span className="statusbar__separator statusbar__item--optional" aria-hidden="true" />
        <span className="statusbar__item statusbar__item--secondary statusbar__item--optional">
          v{APP_VERSION}
        </span>
      </div>
    </footer>
  );
}
