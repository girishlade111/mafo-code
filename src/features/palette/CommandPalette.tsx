import { useEffect, useMemo, useRef, useState } from 'react';
import { Command, Search } from 'lucide-react';

export interface PaletteCommand {
  id: string;
  label: string;
  hint?: string;
  group: string;
  keywords?: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  commands: PaletteCommand[];
  onClose: () => void;
}

function scoreCommand(command: PaletteCommand, query: string): number {
  if (!query) return 1;
  const haystack = `${command.label} ${command.group} ${command.keywords ?? ''}`.toLowerCase();
  const needle = query.toLowerCase();
  if (haystack.includes(needle)) return 3;
  // Subsequence match: "fmt" matches "Format document".
  let index = 0;
  for (const char of needle) {
    const found = haystack.indexOf(char, index);
    if (found === -1) return 0;
    index = found + 1;
  }
  return 1;
}

export function CommandPalette({ open, commands, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const scored = commands
      .map((command) => ({ command, score: scoreCommand(command, query.trim()) }))
      .filter((item) => item.score > 0);
    scored.sort((a, b) => b.score - a.score);
    return scored.map((item) => item.command);
  }, [commands, query]);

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
        setActiveIndex((index) => Math.min(index + 1, Math.max(0, filtered.length - 1)));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((index) => Math.max(0, index - 1));
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        const command = filtered[activeIndex];
        if (command) {
          onClose();
          command.run();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [open, filtered, activeIndex, onClose]);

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
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <div className="palette__search">
          <Search size={14} strokeWidth={1.9} aria-hidden="true" />
          <input
            ref={inputRef}
            className="palette__input"
            type="text"
            value={query}
            placeholder="Type a command…"
            aria-label="Search commands"
            spellCheck={false}
            onChange={(event) => setQuery(event.target.value)}
          />
          <span className="palette__badge" aria-hidden="true">
            <Command size={11} strokeWidth={2} />
            P
          </span>
        </div>
        <div className="palette__list" role="listbox" aria-label="Commands" ref={listRef}>
          {filtered.length === 0 ? (
            <div className="palette__empty">No matching commands</div>
          ) : (
            filtered.map((command, index) => (
              <button
                key={command.id}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                data-active={index === activeIndex ? 'true' : undefined}
                className="palette__item"
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => {
                  onClose();
                  command.run();
                }}
              >
                <span className="palette__item-label">{command.label}</span>
                {command.hint ? <span className="palette__item-hint">{command.hint}</span> : null}
                <span className="palette__item-group">{command.group}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
