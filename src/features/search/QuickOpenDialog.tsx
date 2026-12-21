import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import type { ProjectFile } from '@/types';
import { LANGUAGE_COLOR_VAR } from '@/services/project/project-types';

export interface QuickOpenDialogProps {
  open: boolean;
  files: ProjectFile[];
  onSelect: (fileId: string) => void;
  onClose: () => void;
}

/**
 * Score a file path against a query. Higher is better, 0 means no match.
 * Exact basename > basename prefix > path substring > subsequence.
 */
export function scoreFilePath(file: ProjectFile, query: string): number {
  const needle = query.trim().toLowerCase();
  if (!needle) return 1;
  const path = file.path.toLowerCase();
  const base = file.name.toLowerCase();

  if (base === needle) return 100;
  if (base.startsWith(needle)) return 80;
  if (base.includes(needle)) return 60;
  if (path.includes(needle)) return 40;

  let index = 0;
  for (const char of needle) {
    const found = path.indexOf(char, index);
    if (found === -1) return 0;
    index = found + 1;
  }
  return 10;
}

export function QuickOpenDialog({ open, files, onSelect, onClose }: QuickOpenDialogProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const results = useMemo(() => {
    return files
      .map((file) => ({ file, score: scoreFilePath(file, query) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.file.path.localeCompare(b.file.path))
      .map((item) => item.file);
  }, [files, query]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      return undefined;
    }
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((index) => Math.min(index + 1, Math.max(0, results.length - 1)));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((index) => Math.max(0, index - 1));
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        const file = results[activeIndex];
        if (file) {
          onClose();
          onSelect(file.id);
        }
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [open, results, activeIndex, onClose, onSelect]);

  useEffect(() => {
    const active = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    active?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!open) return null;

  return (
    <div
      className="palette-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="palette" role="dialog" aria-modal="true" aria-label="Quick open file">
        <div className="palette__search">
          <Search size={14} strokeWidth={1.9} aria-hidden="true" />
          <input
            ref={inputRef}
            className="palette__input"
            type="text"
            value={query}
            placeholder="Go to file by name or path..."
            aria-label="Search files"
            spellCheck={false}
            onChange={(event) => setQuery(event.target.value)}
          />
          <span className="palette__badge" aria-hidden="true">
            Ctrl P
          </span>
        </div>
        <div className="palette__list" role="listbox" aria-label="Files" ref={listRef}>
          {results.length === 0 ? (
            <div className="palette__empty">No matching files</div>
          ) : (
            results.map((file, index) => (
              <button
                key={file.id}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                data-active={index === activeIndex ? 'true' : undefined}
                className="palette__item"
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => {
                  onClose();
                  onSelect(file.id);
                }}
              >
                <span
                  className="editor-file-menu__dot"
                  style={{ background: LANGUAGE_COLOR_VAR[file.language] }}
                  aria-hidden="true"
                />
                <span className="palette__item-label">{file.name}</span>
                <span className="palette__item-hint">{file.path}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
