import { describe, expect, it, vi } from 'vitest';
import { executeTerminalCommand, type TerminalContext } from './commands';
import type { ProjectFile, ProjectWorkspace } from '@/types';

function makeFile(id: string, path: string, content: string): ProjectFile {
  const language = path.endsWith('.css')
    ? 'css'
    : path.endsWith('.js')
      ? 'javascript'
      : path.endsWith('.md')
        ? 'markdown'
        : 'html';
  return {
    id,
    name: path.split('/').pop() ?? path,
    path,
    language,
    content,
    revision: 1,
    createdAt: 1,
    updatedAt: 1,
  };
}

function makeWorkspace(): ProjectWorkspace {
  const files = [
    makeFile('f1', 'index.html', '<h1>Hello</h1>\n<p>World</p>'),
    makeFile('f2', 'css/style.css', 'h1 { color: red; }'),
    makeFile('f3', 'app.js', 'console.log("hi");'),
  ];
  return {
    id: 'ws-1',
    schemaVersion: 1,
    files: Object.fromEntries(files.map((file) => [file.id, file])),
    fileOrder: files.map((file) => file.id),
    activeFileId: 'f1',
    entryFileId: 'f1',
    activeWebsitePageId: 'f1',
    updatedAt: 1,
  };
}

function makeContext(overrides: Partial<TerminalContext> = {}): TerminalContext {
  return {
    workspace: makeWorkspace(),
    previewOpen: true,
    saveStatus: 'saved',
    theme: 'dark',
    width: 1280,
    height: 720,
    problems: [],
    logs: 0,
    fontSize: 13,
    fontFamily: 'jetbrains',
    tabSize: 2,
    wordWrap: true,
    lineNumbers: true,
    panelOpen: true,
    panelTab: 'terminal',
    previewPresetId: 'desktop-1280',
    history: [],
    setTheme: vi.fn(),
    setSize: vi.fn(),
    reload: vi.fn(),
    openPanel: vi.fn(),
    setPanelOpen: vi.fn(),
    setPreviewOpen: vi.fn(),
    setPanelTab: vi.fn(),
    setPreviewPreset: vi.fn(),
    setFontSize: vi.fn(),
    setFontFamily: vi.fn(),
    setTabSize: vi.fn(),
    setWordWrap: vi.fn(),
    setLineNumbers: vi.fn(),
    clearLogs: vi.fn(),
    openFile: vi.fn(),
    createFile: vi.fn((path: string) => path),
    duplicateFile: vi.fn(() => 'index copy.html'),
    deleteFile: vi.fn(() => true),
    renameFile: vi.fn((_fileId: string, path: string) => path),
    setEntryFile: vi.fn(() => true),
    saveNow: vi.fn(async () => true),
    gotoLine: vi.fn(),
    ...overrides,
  };
}

function textOf(result: ReturnType<typeof executeTerminalCommand>): string {
  return result.lines.map((line) => line.text).join('\n');
}

describe('terminal commands', () => {
  it('lists files with numbers', () => {
    const result = executeTerminalCommand('files', makeContext());
    expect(textOf(result)).toContain('1. index.html');
    expect(textOf(result)).toContain('2. css/style.css');
  });

  it('opens a file by number and by path', () => {
    const context = makeContext();
    executeTerminalCommand('open 2', context);
    expect(context.openFile).toHaveBeenCalledWith('f2');
    executeTerminalCommand('open app.js', context);
    expect(context.openFile).toHaveBeenCalledWith('f3');
  });

  it('creates a file and surfaces store errors', () => {
    const context = makeContext();
    expect(textOf(executeTerminalCommand('new pages/about.html', context))).toContain(
      'Created pages/about.html.',
    );
    const failing = makeContext({
      createFile: () => {
        throw new Error('A file with that path already exists.');
      },
    });
    expect(textOf(executeTerminalCommand('new index.html', failing))).toContain('already exists');
  });

  it('sets and shows the entry page', () => {
    const context = makeContext();
    expect(textOf(executeTerminalCommand('entry', context))).toContain('index.html');
    executeTerminalCommand('entry css/style.css', context);
    expect(context.setEntryFile).toHaveBeenCalledWith('f2');
  });

  it('goes to a line in the active file', () => {
    const context = makeContext();
    executeTerminalCommand('goto 2 5', context);
    expect(context.gotoLine).toHaveBeenCalledWith('f1', 2, 5);
  });

  it('finds text across files', () => {
    const result = executeTerminalCommand('find hello', makeContext());
    expect(textOf(result)).toContain('index.html:1');
    expect(textOf(result)).toContain('1 match');
  });

  it('prints a file with cat', () => {
    const result = executeTerminalCommand('cat app.js', makeContext());
    expect(textOf(result)).toContain('console.log("hi");');
  });

  it('counts lines, words, and bytes with wc', () => {
    const result = executeTerminalCommand('wc', makeContext());
    expect(textOf(result)).toContain('Total:');
    expect(textOf(result)).toContain('index.html: 2 lines');
  });

  it('toggles panel and preview', () => {
    const context = makeContext();
    executeTerminalCommand('panel off', context);
    expect(context.setPanelOpen).toHaveBeenCalledWith(false);
    executeTerminalCommand('panel console', context);
    expect(context.setPanelTab).toHaveBeenCalledWith('console');
    executeTerminalCommand('preview off', context);
    expect(context.setPreviewOpen).toHaveBeenCalledWith(false);
    executeTerminalCommand('preview', context);
    expect(context.setPreviewOpen).toHaveBeenCalledWith(false);
  });

  it('applies a preview preset by kind', () => {
    const context = makeContext();
    executeTerminalCommand('preset mobile', context);
    expect(context.setPreviewPreset).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'mobile' }),
    );
  });

  it('sets editor preferences with validation', () => {
    const context = makeContext();
    executeTerminalCommand('font 16', context);
    expect(context.setFontSize).toHaveBeenCalledWith(16);
    expect(textOf(executeTerminalCommand('font 99', context))).toContain('Usage: font');
    executeTerminalCommand('tabsize 4', context);
    expect(context.setTabSize).toHaveBeenCalledWith(4);
    executeTerminalCommand('wrap off', context);
    expect(context.setWordWrap).toHaveBeenCalledWith(false);
    executeTerminalCommand('numbers off', context);
    expect(context.setLineNumbers).toHaveBeenCalledWith(false);
  });

  it('shows history and shortcuts', () => {
    const context = makeContext({ history: ['status', 'files'] });
    expect(textOf(executeTerminalCommand('history', context))).toContain('status');
    expect(textOf(executeTerminalCommand('shortcuts', context))).toContain('Ctrl+Tab');
  });

  it('deletes a file with rm and refuses the last file', () => {
    const context = makeContext();
    const result = executeTerminalCommand('rm app.js', context);
    expect(textOf(result)).toContain('Deleted app.js.');
    expect(context.deleteFile).toHaveBeenCalledWith('f3');

    const lastFile = makeContext({
      workspace: {
        ...makeWorkspace(),
        files: { f1: makeFile('f1', 'index.html', '<h1>Hello</h1>') },
        fileOrder: ['f1'],
        activeFileId: 'f1',
        entryFileId: 'f1',
        activeWebsitePageId: 'f1',
      },
    });
    expect(textOf(executeTerminalCommand('rm index.html', lastFile))).toContain(
      'Cannot delete the last file',
    );
  });

  it('renames a file with mv and surfaces store errors', () => {
    const context = makeContext();
    const result = executeTerminalCommand('mv app.js src/app.js', context);
    expect(textOf(result)).toContain('Renamed app.js to src/app.js.');
    expect(context.renameFile).toHaveBeenCalledWith('f3', 'src/app.js');

    const failing = makeContext({
      renameFile: () => {
        throw new Error('A file with that path already exists.');
      },
    });
    expect(textOf(executeTerminalCommand('mv app.js index.html', failing))).toContain(
      'already exists',
    );
  });

  it('creates an empty file with touch and skips existing files', () => {
    const context = makeContext();
    expect(textOf(executeTerminalCommand('touch pages/new.html', context))).toContain(
      'Created pages/new.html.',
    );
    expect(context.createFile).toHaveBeenCalledWith('pages/new.html');
    expect(textOf(executeTerminalCommand('touch index.html', context))).toContain(
      'index.html already exists.',
    );
  });

  it('rejects unknown commands', () => {
    expect(textOf(executeTerminalCommand('frobnicate', makeContext()))).toContain(
      'Unknown command: frobnicate',
    );
  });
});
