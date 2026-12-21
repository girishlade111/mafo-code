import { useEffect, useRef, useState } from 'react';
import { TerminalSquare } from 'lucide-react';
import { executeTerminalCommand } from '@/services/terminal/commands';
import { canFormatLanguage, formatSource } from '@/services/format/formatter';
import { LANGUAGE_LABEL } from '@/services/project/project-types';
import { useDiagnosticsStore } from '@/stores/diagnostics-store';
import { useEditorStore } from '@/stores/editor-store';
import { useRuntimeStore } from '@/stores/runtime-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { createId } from '@/utils/id';
import type { TerminalEntry } from '@/types';

function entry(kind: TerminalEntry['kind'], text: string): TerminalEntry {
  return { id: createId('term'), kind, text };
}

const WELCOME: TerminalEntry[] = [
  entry('system', 'Mafó Code terminal. This is a small command console, not a system shell.'),
  entry('system', 'Type "help" to list commands.'),
];

export function TerminalPanel() {
  const workspace = useWorkspaceStore((state) => state.workspace);
  const saveStatus = useWorkspaceStore((state) => state.saveStatus);
  const theme = useSettingsStore((state) => state.theme);
  const previewOpen = useSettingsStore((state) => state.previewOpen);
  const width = useSettingsStore((state) => state.previewWidth);
  const height = useSettingsStore((state) => state.previewHeight);
  const update = useSettingsStore((state) => state.update);
  const fontSize = useSettingsStore((state) => state.fontSize);
  const fontFamily = useSettingsStore((state) => state.fontFamily);
  const tabSize = useSettingsStore((state) => state.tabSize);
  const wordWrap = useSettingsStore((state) => state.wordWrap);
  const lineNumbers = useSettingsStore((state) => state.lineNumbers);
  const panelOpen = useSettingsStore((state) => state.panelOpen);
  const panelTab = useSettingsStore((state) => state.panelTab);
  const previewPresetId = useSettingsStore((state) => state.previewPresetId);
  const logs = useRuntimeStore((state) => state.logs);
  const requestRestart = useRuntimeStore((state) => state.requestRestart);
  const clearLogs = useRuntimeStore((state) => state.clearLogs);
  const selectFile = useWorkspaceStore((state) => state.selectFile);
  const createFile = useWorkspaceStore((state) => state.createFile);
  const duplicateFile = useWorkspaceStore((state) => state.duplicateFile);
  const deleteFile = useWorkspaceStore((state) => state.deleteFile);
  const renameFile = useWorkspaceStore((state) => state.renameFile);
  const setEntryFile = useWorkspaceStore((state) => state.setEntryFile);
  const saveNow = useWorkspaceStore((state) => state.saveNow);
  const requestNavigation = useEditorStore((state) => state.requestNavigation);
  const staticProblems = useDiagnosticsStore((state) => state.staticProblems);
  const runtimeProblems = useDiagnosticsStore((state) => state.runtimeProblems);
  const markdownProblems = useDiagnosticsStore((state) => state.markdownProblems);

  const [entries, setEntries] = useState<TerminalEntry[]>(WELCOME);
  const [value, setValue] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const outputRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const output = outputRef.current;
    if (output) output.scrollTop = output.scrollHeight;
  }, [entries]);

  const submit = () => {
    const raw = value;
    const command = raw.trim();
    if (!command) return;
    setHistory((items) => [command, ...items].slice(0, 50));
    setHistoryIndex(null);
    setValue('');

    const result = executeTerminalCommand(command, {
      workspace,
      previewOpen,
      saveStatus,
      theme,
      width,
      height,
      problems: [...staticProblems, ...runtimeProblems, ...markdownProblems],
      logs: logs.length,
      fontSize,
      fontFamily,
      tabSize,
      wordWrap,
      lineNumbers,
      panelOpen,
      panelTab,
      previewPresetId,
      history,
      setTheme: (next) => update({ theme: next }),
      setSize: (nextWidth, nextHeight) =>
        update({
          previewPresetId: 'custom',
          previewWidth: nextWidth,
          previewHeight: nextHeight,
        }),
      reload: requestRestart,
      openPanel: (tab) => update({ panelOpen: true, panelTab: tab }),
      setPanelOpen: (open) => update({ panelOpen: open }),
      setPreviewOpen: (open) => update({ previewOpen: open }),
      setPanelTab: (tab) => update({ panelTab: tab }),
      setPreviewPreset: (preset) =>
        update({
          previewPresetId: preset.id,
          previewWidth: preset.width,
          previewHeight: preset.height,
        }),
      setFontSize: (size) => update({ fontSize: size }),
      setFontFamily: (family) => update({ fontFamily: family }),
      setTabSize: (size) => update({ tabSize: size }),
      setWordWrap: (wrap) => update({ wordWrap: wrap }),
      setLineNumbers: (show) => update({ lineNumbers: show }),
      clearLogs,
      openFile: (fileId) => {
        selectFile(fileId);
        update({ activeFile: fileId });
      },
      createFile: (path) => createFile(path).path,
      duplicateFile: (fileId, targetPath) => duplicateFile(fileId, targetPath)?.path ?? null,
      deleteFile: (fileId) => deleteFile(fileId),
      renameFile: (fileId, path) => renameFile(fileId, path).path,
      setEntryFile,
      saveNow: () => saveNow({ explicit: true }),
      gotoLine: (fileId, line, column) => requestNavigation(fileId, line, column),
      formatActiveFile: async (fileId) => {
        const state = useWorkspaceStore.getState();
        const file = state.workspace.files[fileId];
        if (!file) return [{ kind: 'error', text: 'That file is no longer open.' }];
        if (!canFormatLanguage(file.language)) {
          return [
            {
              kind: 'error',
              text: `Formatting is not available for ${LANGUAGE_LABEL[file.language]} files.`,
            },
          ];
        }
        const result = await formatSource(file.content, file.language, {
          tabSize: useSettingsStore.getState().tabSize,
        });
        if (!result.ok) {
          return [{ kind: 'error', text: result.error ?? 'Could not format this file.' }];
        }
        if (!result.changed) {
          return [{ kind: 'output', text: `${file.path} is already formatted.` }];
        }
        state.setFileContent(fileId, result.content);
        return [{ kind: 'output', text: `Formatted ${file.path}.` }];
      },
    });

    if (result.clear) {
      setEntries([]);
      return;
    }
    if (result.lines.length === 0 && !result.run) return;
    setEntries((items) =>
      [...items, entry('command', command), ...result.lines.map((line) => entry(line.kind, line.text))].slice(
        -400,
      ),
    );
    if (result.run) {
      void result.run().then((lines) => {
        if (lines.length === 0) return;
        setEntries((items) => [...items, ...lines.map((line) => entry(line.kind, line.text))].slice(-400));
      });
    }
  };

  const onHistory = (direction: -1 | 1) => {
    if (history.length === 0) return;
    const current = historyIndex ?? -1;
    const next = Math.min(history.length - 1, Math.max(0, current + direction));
    setHistoryIndex(next);
    setValue(history[next] ?? '');
  };

  return (
    <div className="terminal" onClick={() => inputRef.current?.focus()}>
      <div className="terminal__output" ref={outputRef} role="log" aria-live="polite">
        {entries.length === 0 ? (
          <div className="panel-empty">
            <TerminalSquare size={17} strokeWidth={1.5} aria-hidden="true" />
            <span className="panel-empty__title">Terminal cleared</span>
            <span>Type "help" for available commands.</span>
          </div>
        ) : (
          entries.map((item) => (
            <div key={item.id} className="terminal__line" data-kind={item.kind}>
              {item.text}
            </div>
          ))
        )}
      </div>
      <div className="terminal__input-row">
        <span className="terminal__prompt" aria-hidden="true">
          &gt;
        </span>
        <input
          ref={inputRef}
          className="terminal__input"
          aria-label="Terminal command"
          placeholder="Type a command"
          value={value}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              submit();
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              onHistory(1);
            } else if (event.key === 'ArrowDown') {
              event.preventDefault();
              onHistory(-1);
            } else if (event.key === 'l' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              setEntries([]);
            }
          }}
        />
      </div>
    </div>
  );
}
