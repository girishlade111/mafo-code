// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  isSafeProjectPath,
  normalizeProjectPath,
  ProjectPathError,
  resolveProjectReference,
} from './project-paths';
import { derivePreviewBundle } from './preview-adapter';
import { upgradeLegacyWorkspaceRecord } from '@/services/storage/db';
import { migrateLegacyRecord, recordToWorkspace } from '@/services/storage/workspace-repository';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { executeTerminalCommand } from '@/services/terminal/commands';

describe('virtual project paths', () => {
  it('normalizes nested relative paths while preserving case and rejecting unsafe paths', () => {
    expect(normalizeProjectPath('pages\\About.html')).toBe('pages/About.html');
    expect(normalizeProjectPath('./css/main.css')).toBe('css/main.css');

    for (const unsafe of ['', '   ', '../secret.js', 'a/../../b.css', '/etc/passwd', 'C:\\app\\index.html', 'bad\u0000.js', 'folder/']) {
      expect(isSafeProjectPath(unsafe)).toBe(false);
      expect(() => normalizeProjectPath(unsafe)).toThrow(ProjectPathError);
    }
  });

  it('resolves relative references safely without escaping project root', () => {
    expect(resolveProjectReference('../css/main.css?v=1', 'pages/about.html')).toBe('css/main.css');
    expect(resolveProjectReference('../../outside.css', 'pages/about.html')).toBeNull();
    expect(resolveProjectReference('https://cdn.example.com/app.js', 'index.html')).toBeNull();
  });
});

describe('workspace store multi-file operations', () => {
  beforeEach(async () => {
    await useWorkspaceStore.getState().resetWorkspace();
  });

  it('supports creating multiple files of the same language, duplicate basenames, and JSON/Markdown', () => {
    const store = useWorkspaceStore.getState();
    const about1 = store.createFile('pages/about.html', '<h1>Pages About</h1>');
    const about2 = store.createFile('archive/about.html', '<h1>Archive About</h1>');
    const json = store.createFile('data/products.json', '{"count":1}');
    const md = store.createFile('docs/README.md', '# Guide');

    expect(about1.id).not.toBe(about2.id);
    expect(about1.path).toBe('pages/about.html');
    expect(about2.path).toBe('archive/about.html');
    expect(json.language).toBe('json');
    expect(md.language).toBe('markdown');
    expect(() => store.createFile('pages/about.html')).toThrow(ProjectPathError);
  });

  it('ignores equal-value content updates and increments revision only on real changes', () => {
    const store = useWorkspaceStore.getState();
    const initial = store.getFileByPath('index.html')!;
    store.setFileContent(initial.id, initial.content);
    expect(store.getFileById(initial.id)?.revision).toBe(initial.revision);

    store.setFileContent(initial.id, '<h1>Updated</h1>');
    const updated = store.getFileById(initial.id)!;
    expect(updated.revision).toBe(initial.revision + 1);
    expect(updated.content).toBe('<h1>Updated</h1>');
    expect(store.getFileByPath('style.css')?.revision).toBe(1);
  });

  it('renames within same language, rejects cross-language rename, duplicates, and allows deleting all files', () => {
    const store = useWorkspaceStore.getState();
    const about = store.createFile('about.html', '<p>About</p>');
    const renamed = store.renameFile(about.id, 'pages/company.html');
    expect(renamed.id).toBe(about.id);
    expect(renamed.path).toBe('pages/company.html');
    expect(() => store.renameFile(about.id, 'pages/company.css')).toThrow(ProjectPathError);

    const copy = store.duplicateFile(about.id, 'pages/company-copy.html');
    expect(copy).not.toBeNull();
    expect(copy?.id).not.toBe(about.id);
    expect(copy?.content).toBe('<p>About</p>');

    for (const id of [...useWorkspaceStore.getState().workspace.fileOrder]) {
      expect(useWorkspaceStore.getState().deleteFile(id)).toBe(true);
    }
    const empty = useWorkspaceStore.getState().workspace;
    expect(empty.fileOrder).toEqual([]);
    expect(empty.activeFileId).toBeNull();
    expect(empty.entryFileId).toBeNull();
  });

  it('handles merge conflicts with skip, overwrite, and rename without losing unrelated files', () => {
    const store = useWorkspaceStore.getState();
    store.setFileContent('html', '<h1>Original</h1>');
    const result = store.applyImport(
      [
        { path: 'index.html', name: 'index.html', content: '<h1>Incoming</h1>', language: 'html' },
        { path: 'style.css', name: 'style.css', content: 'body { color: blue; }', language: 'css' },
        { path: 'data/config.json', name: 'config.json', content: '{}', language: 'json' },
      ],
      {
        mode: 'merge',
        conflict: 'skip',
        conflictDecisions: {
          'index.html': 'rename',
          'style.css': 'overwrite',
        },
      },
    );

    expect(result).toEqual({ added: 2, updated: 1, skipped: 0, renamed: 1 });
    expect(store.getFileByPath('index.html')?.content).toBe('<h1>Original</h1>');
    expect(store.getFileByPath('index-2.html')?.content).toBe('<h1>Incoming</h1>');
    expect(store.getFileByPath('style.css')?.content).toBe('body { color: blue; }');
    expect(store.getFileByPath('data/config.json')?.content).toBe('{}');
  });
});

describe('legacy migration and compatibility', () => {
  it('migrates v1 legacy workspace records while preserving empty files and timestamps', () => {
    const upgraded = upgradeLegacyWorkspaceRecord({
      id: 'default',
      schemaVersion: 1,
      html: '<h1>Legacy</h1>',
      css: '',
      js: 'console.log("legacy");',
      updatedAt: 123456,
    });
    expect(upgraded).not.toBeNull();
    expect(upgraded?.schemaVersion).toBe(2);
    expect(upgraded?.updatedAt).toBe(123456);
    expect(upgraded?.files.map((f) => [f.path, f.content])).toEqual([
      ['index.html', '<h1>Legacy</h1>'],
      ['style.css', ''],
      ['script.js', 'console.log("legacy");'],
    ]);

    const ws = migrateLegacyRecord({
      html: '<h1>Legacy</h1>',
      css: '',
      js: '',
      updatedAt: 999,
    });
    expect(ws?.entryFileId).toBe('html');
    expect(ws?.activeWebsitePageId).toBe('html');
    expect(ws?.files.css.content).toBe('');
  });

  it('rejects corrupt v2 records while accepting valid empty workspaces', () => {
    expect(
      recordToWorkspace({
        id: 'default',
        schemaVersion: 2,
        files: null as unknown as [],
        fileOrder: [],
        activeFileId: null,
        entryFileId: null,
        updatedAt: 1,
      }),
    ).toBeNull();

    const empty = recordToWorkspace({
      id: 'default',
      schemaVersion: 2,
      files: [],
      fileOrder: [],
      activeFileId: null,
      entryFileId: null,
      updatedAt: 1,
    });
    expect(empty?.fileOrder).toEqual([]);
  });

  it('does not blindly inject unreferenced CSS/JS in non-legacy multi-file previews and lists files in terminal', async () => {
    await useWorkspaceStore.getState().resetWorkspace();
    const store = useWorkspaceStore.getState();
    store.applyImport(
      [
        { path: 'index.html', name: 'index.html', content: '<link rel="stylesheet" href="css/main.css"><h1>Home</h1>', language: 'html' },
        { path: 'css/main.css', name: 'main.css', content: 'h1 { color: red; }', language: 'css' },
        { path: 'css/unused.css', name: 'unused.css', content: 'body { display: none; }', language: 'css' },
        { path: 'js/unused.js', name: 'unused.js', content: 'alert(1)', language: 'javascript' },
      ],
      { mode: 'replace', conflict: 'overwrite', entryPath: 'index.html' },
    );

    const bundle = derivePreviewBundle(useWorkspaceStore.getState().workspace);
    expect(bundle.sources.css).toBe('h1 { color: red; }');
    expect(bundle.sources.js).toBe('');

    const term = executeTerminalCommand('files', {
      workspace: useWorkspaceStore.getState().workspace,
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
      setTheme: () => {},
      setSize: () => {},
      reload: () => {},
      openPanel: () => {},
      setPanelOpen: () => {},
      setPreviewOpen: () => {},
      setPanelTab: () => {},
      setPreviewPreset: () => {},
      setFontSize: () => {},
      setFontFamily: () => {},
      setTabSize: () => {},
      setWordWrap: () => {},
      setLineNumbers: () => {},
      clearLogs: () => {},
      openFile: () => {},
      createFile: (path) => path,
      duplicateFile: () => null,
      deleteFile: () => true,
      renameFile: (_fileId, path) => path,
      setEntryFile: () => false,
      saveNow: async () => true,
      gotoLine: () => {},
    });
    expect(term.lines.map((line) => line.text).join('\n')).toContain('css/unused.css');
  });
});
