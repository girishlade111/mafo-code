import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Dialog } from '@/components/Dialog';
import { searchWorkspace, type SearchMatch } from '@/services/search/search-service';
import { useEditorStore } from '@/stores/editor-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { useSettingsStore } from '@/stores/settings-store';

interface GlobalSearchDialogProps {
  open: boolean;
  onClose: () => void;
}

export function GlobalSearchDialog({ open, onClose }: GlobalSearchDialogProps) {
  const workspace = useWorkspaceStore((state) => state.workspace);
  const selectFile = useWorkspaceStore((state) => state.selectFile);
  const requestNavigation = useEditorStore((state) => state.requestNavigation);
  const update = useSettingsStore((state) => state.update);

  const [query, setQuery] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [fileFilter, setFileFilter] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  const result = useMemo(
    () =>
      searchWorkspace(workspace, {
        query,
        caseSensitive,
        useRegex,
        wholeWord,
        fileFilter,
        maxResults: 500,
      }),
    [workspace, query, caseSensitive, useRegex, wholeWord, fileFilter],
  );

  const openMatch = (match: SearchMatch) => {
    selectFile(match.fileId);
    update({ activeFile: match.fileId });
    requestNavigation(match.fileId, match.line, match.column);
    onClose();
  };

  return (
    <Dialog
      open={open}
      title="Search in project"
      description="Find text across every file. Click a result to jump to the line."
      wide
      onClose={onClose}
      footer={
        <button type="button" className="ui-button ui-button--primary" onClick={onClose}>
          Close
        </button>
      }
    >
      <div className="search-dialog__controls">
        <div className="search-dialog__field">
          <Search size={13} strokeWidth={1.9} aria-hidden="true" />
          <input
            ref={inputRef}
            className="ui-input"
            type="text"
            value={query}
            placeholder="Search text…"
            aria-label="Search text"
            spellCheck={false}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <input
          className="ui-input"
          type="text"
          value={fileFilter}
          placeholder="File filter (e.g. css/)"
          aria-label="Filter by file path"
          spellCheck={false}
          onChange={(event) => setFileFilter(event.target.value)}
        />
      </div>
      <div className="search-dialog__toggles" role="group" aria-label="Search options">
        <label className="search-dialog__toggle">
          <input
            type="checkbox"
            checked={caseSensitive}
            onChange={(event) => setCaseSensitive(event.target.checked)}
          />
          Match case
        </label>
        <label className="search-dialog__toggle">
          <input
            type="checkbox"
            checked={wholeWord}
            onChange={(event) => setWholeWord(event.target.checked)}
          />
          Whole word
        </label>
        <label className="search-dialog__toggle">
          <input
            type="checkbox"
            checked={useRegex}
            onChange={(event) => setUseRegex(event.target.checked)}
          />
          Regular expression
        </label>
      </div>

      {result.error ? (
        <div className="dialog-note dialog-note--error" role="alert">
          {result.error}
        </div>
      ) : null}

      {!query.trim() ? (
        <div className="search-dialog__empty">Type something to search across {Object.keys(workspace.files).length} files.</div>
      ) : result.totalMatches === 0 ? (
        <div className="search-dialog__empty">No matches for “{query}”.</div>
      ) : (
        <>
          <div className="search-dialog__summary">
            {result.totalMatches} match{result.totalMatches === 1 ? '' : 'es'} in{' '}
            {result.files.length} file{result.files.length === 1 ? '' : 's'}
            {result.truncated ? ' (showing first 500)' : ''}
          </div>
          <div className="search-dialog__results" role="list">
            {result.files.map((fileGroup) => (
              <div key={fileGroup.fileId} className="search-dialog__group">
                <div className="search-dialog__path">{fileGroup.path}</div>
                {fileGroup.matches.map((match) => (
                  <button
                    key={`${match.fileId}:${match.line}:${match.column}`}
                    type="button"
                    className="search-dialog__match"
                    onClick={() => openMatch(match)}
                  >
                    <span className="search-dialog__line">{match.line}</span>
                    <span className="search-dialog__text">
                      {match.lineText.slice(Math.max(0, match.matchStart - 30), match.matchStart)}
                      <mark>
                        {match.lineText.slice(match.matchStart, match.matchEnd)}
                      </mark>
                      {match.lineText.slice(match.matchEnd, match.matchEnd + 60)}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </Dialog>
  );
}
