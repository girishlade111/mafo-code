import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bug,
  Copy,
  Info,
  MessageSquare,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { LogEntry, LogLevel } from '@/types';
import { useRuntimeStore } from '@/stores/runtime-store';
import { useSettingsStore } from '@/stores/settings-store';
import { notify } from '@/stores/notification-store';

const LEVEL_ICONS: Record<LogLevel, typeof MessageSquare> = {
  log: MessageSquare,
  info: Info,
  warn: AlertTriangle,
  error: XCircle,
  debug: Bug,
  system: Terminal,
};

type ConsoleFilter = 'all' | 'info' | 'warn' | 'error';

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(
    2,
    '0',
  )}:${String(date.getSeconds()).padStart(2, '0')}`;
}

function entryText(entry: LogEntry): string {
  return entry.args.map((arg) => arg.text).join(' ');
}

function matchesFilter(entry: LogEntry, filter: ConsoleFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'info') return entry.level === 'info' || entry.level === 'log' || entry.level === 'debug';
  if (filter === 'warn') return entry.level === 'warn';
  return entry.level === 'error';
}

function ConsoleRow({ entry }: { entry: LogEntry }) {
  const Icon = LEVEL_ICONS[entry.level] ?? MessageSquare;
  const text = entryText(entry);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(entry.args.map((arg) => arg.detail ?? arg.text).join('\n'));
      notify('success', 'Console entry copied.');
    } catch {
      notify('error', 'Clipboard is unavailable in this browser context.');
    }
  };

  return (
    <div className="console-row" data-level={entry.level} data-origin={entry.origin}>
      <span className="console-row__icon">
        <Icon size={11} strokeWidth={2} aria-hidden="true" />
      </span>
      <span className="console-row__time">{formatTime(entry.timestamp)}</span>
      <span className="console-row__message">
        <span className="console-row__args">
          {entry.args.map((arg, index) =>
            arg.detail ? (
              <details key={index} className="console-arg">
                <summary>{arg.text}</summary>
                <pre className="console-arg__detail">{arg.detail}</pre>
              </details>
            ) : (
              <span key={index} className="console-row__arg">
                {arg.text}
              </span>
            ),
          )}
        </span>
        {entry.repeatCount && entry.repeatCount > 1 ? (
          <span className="console-row__repeat" title={`Repeated ${entry.repeatCount} times`}>
            ×{entry.repeatCount}
          </span>
        ) : null}
        {entry.stack ? (
          <details className="console-arg">
            <summary>Stack trace</summary>
            <pre className="console-arg__detail">{entry.stack}</pre>
          </details>
        ) : null}
      </span>
      <span className="console-row__actions">
        <button type="button" className="ui-button ui-button--icon" aria-label="Copy entry" onClick={() => void copy()}>
          <Copy size={11} strokeWidth={1.8} />
        </button>
      </span>
      {text.length === 0 ? <span className="visually-hidden">Empty console entry</span> : null}
    </div>
  );
}

export function ConsolePanel() {
  const logs = useRuntimeStore((state) => state.logs);
  const clearLogs = useRuntimeStore((state) => state.clearLogs);
  const autoScroll = useSettingsStore((state) => state.consoleAutoScroll);
  const preserve = useSettingsStore((state) => state.consolePreserveLogs);
  const update = useSettingsStore((state) => state.update);
  const [filter, setFilter] = useState<ConsoleFilter>('all');
  const [search, setSearch] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return logs.filter((entry) => {
      if (!matchesFilter(entry, filter)) return false;
      if (!needle) return true;
      return (
        entryText(entry).toLowerCase().includes(needle) ||
        (entry.stack ?? '').toLowerCase().includes(needle)
      );
    });
  }, [logs, filter, search]);

  useEffect(() => {
    if (!autoScroll) return;
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [visible.length, autoScroll]);

  return (
    <>
      <div className="panel-toolbar">
        <div role="group" aria-label="Console level filter" style={{ display: 'flex', gap: 2 }}>
          {(['all', 'info', 'warn', 'error'] as ConsoleFilter[]).map((value) => (
            <button
              key={value}
              type="button"
              className={`filter-chip${filter === value ? ' is-active' : ''}`}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {value === 'all' ? 'All' : value === 'warn' ? 'Warnings' : value === 'error' ? 'Errors' : 'Info'}
            </button>
          ))}
        </div>
        <input
          className="ui-input"
          type="search"
          placeholder="Filter output"
          aria-label="Filter console output"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={{ width: 150, marginLeft: 4 }}
        />
        <span className="panel-toolbar__spacer" />
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-muted)', fontSize: 10 }}>
          <input
            type="checkbox"
            checked={preserve}
            onChange={(event) => update({ consolePreserveLogs: event.target.checked })}
          />
          Preserve
        </label>
        <button
          type="button"
          aria-label={autoScroll ? 'Disable console auto-scroll' : 'Enable console auto-scroll'}
          aria-pressed={autoScroll}
          className={`ui-button ui-button--icon ui-button--small${autoScroll ? ' is-active' : ''}`}
          data-tooltip="Auto-scroll"
          onClick={() => update({ consoleAutoScroll: !autoScroll })}
        >
          <Terminal size={12} strokeWidth={1.8} />
        </button>
        <button
          type="button"
          className="ui-button ui-button--icon ui-button--small"
          aria-label="Clear console"
          data-tooltip="Clear"
          onClick={clearLogs}
        >
          <Trash2 size={12} strokeWidth={1.8} />
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="panel-empty">
          <MessageSquare size={17} strokeWidth={1.5} aria-hidden="true" />
          <span className="panel-empty__title">No console output</span>
          <span>{logs.length === 0 ? 'Messages from the preview appear here.' : 'No entries match this filter.'}</span>
        </div>
      ) : (
        <div className="console-list" ref={listRef} role="log" aria-live="polite" aria-relevant="additions">
          {visible.map((entry) => (
            <ConsoleRow key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </>
  );
}
